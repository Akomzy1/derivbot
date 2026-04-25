import { TickCandleBuilder, evaluateRisk, evaluateSyntheticMomentumBreakout, type Candle } from "@derivbot/core";
import { prisma } from "@derivbot/db";
import { DerivWebSocketClient } from "@derivbot/deriv";
import { loadEnv } from "@derivbot/env";

const env = loadEnv();
const runners = new Map<string, BotRunner>();
let shuttingDown = false;

async function main() {
  console.log(`Worker starting. dryRun=${env.BOT_DRY_RUN} allowLiveTrading=${env.ALLOW_LIVE_TRADING}`);
  await reconcile();
  const timer = setInterval(() => void reconcile(), 5000);

  const shutdown = async () => {
    shuttingDown = true;
    clearInterval(timer);
    await Promise.all([...runners.values()].map((runner) => runner.stop("Worker shutdown")));
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());
}

async function reconcile() {
  if (shuttingDown) return;
  const bots = await prisma.bot.findMany({
    where: { status: "RUNNING", isEnabled: true },
    include: { strategyConfig: true, derivAccount: true }
  });
  const activeIds = new Set(bots.map((bot) => bot.id));
  for (const bot of bots) {
    if (!runners.has(bot.id)) {
      const runner = new BotRunner(bot);
      runners.set(bot.id, runner);
      void runner.start().catch(async (error) => {
        await writeLog(bot.userId, bot.id, "error", "Runner crashed", { error: String(error) });
        runners.delete(bot.id);
      });
    }
  }
  for (const [botId, runner] of runners.entries()) {
    if (!activeIds.has(botId)) {
      await runner.stop("Bot no longer active");
      runners.delete(botId);
    }
  }
}

type LoadedBot = Awaited<ReturnType<typeof prisma.bot.findMany<{ include: { strategyConfig: true; derivAccount: true } }>>>[number];

class BotRunner {
  private readonly candles: Candle[] = [];
  private readonly builder: TickCandleBuilder;
  private readonly client: DerivWebSocketClient;
  private subscriptionId = "";
  private stopped = false;
  private processing = false;

  constructor(private readonly bot: LoadedBot) {
    const config = bot.strategyConfig;
    if (!config) throw new Error(`Bot ${bot.id} has no strategy config`);
    this.builder = new TickCandleBuilder(config.candleSizeTicks);
    this.client = new DerivWebSocketClient({
      url: env.DERIV_WS_AUTH_URL || env.DERIV_WS_PUBLIC_URL,
      dryRun: env.BOT_DRY_RUN,
      allowLiveTrading: env.ALLOW_LIVE_TRADING,
      logger: (level, message, meta) => void writeLog(bot.userId, bot.id, level, message, meta)
    });
  }

  async start() {
    await writeLog(this.bot.userId, this.bot.id, "info", "Bot runner starting", { symbol: this.bot.symbol });
    await this.client.connect();
    const token = this.bot.derivAccount?.tokenCiphertext ? Buffer.from(this.bot.derivAccount.tokenCiphertext, "base64").toString("utf8") : "";
    if (token) {
      await this.client.authorize(token);
      await writeLog(this.bot.userId, this.bot.id, "info", "Deriv token authorized");
    } else {
      await writeLog(this.bot.userId, this.bot.id, "warn", "No Deriv token stored; dry-run/public operations only");
    }
    this.subscriptionId = await this.client.subscribeTicks(this.bot.symbol, (tick) => {
      const completed = this.builder.addTick(tick);
      if (completed) {
        this.candles.push(completed);
        if (this.candles.length > 300) this.candles.shift();
        void this.onCandle();
      }
    });
  }

  async stop(reason: string) {
    this.stopped = true;
    if (this.subscriptionId) await this.client.unsubscribe(this.subscriptionId).catch(() => undefined);
    this.client.close();
    await writeLog(this.bot.userId, this.bot.id, "info", "Bot runner stopped", { reason });
  }

  private async onCandle() {
    if (this.stopped || this.processing || !this.bot.strategyConfig) return;
    this.processing = true;
    try {
      const signal = evaluateSyntheticMomentumBreakout(this.candles, {
        candleSizeTicks: this.bot.strategyConfig.candleSizeTicks,
        emaFast: this.bot.strategyConfig.emaFast,
        emaMedium: this.bot.strategyConfig.emaMedium,
        emaTrend: this.bot.strategyConfig.emaTrend,
        rsiPeriod: this.bot.strategyConfig.rsiPeriod,
        atrPeriod: this.bot.strategyConfig.atrPeriod,
        breakoutLookback: this.bot.strategyConfig.breakoutLookback,
        cooldownSeconds: this.bot.strategyConfig.cooldownSeconds,
        maxTradesPerDay: this.bot.strategyConfig.maxTradesPerDay,
        maxDailyLoss: Number(this.bot.strategyConfig.maxDailyLoss),
        maxConsecutiveLosses: this.bot.strategyConfig.maxConsecutiveLosses
      });
      if (signal.action === "NO_TRADE") {
        await writeLog(this.bot.userId, this.bot.id, "info", "No trade", { reason: signal.reason });
        return;
      }

      const risk = await this.getRiskDecision();
      if (!risk.allowed) {
        await writeLog(this.bot.userId, this.bot.id, "warn", "Risk blocked signal", { signal, reasons: risk.reasons });
        return;
      }

      const proposal = await this.client.proposal({
        symbol: this.bot.symbol,
        contract_type: signal.action,
        amount: Number(this.bot.stake),
        basis: "stake",
        currency: this.bot.currency,
        duration: this.bot.duration,
        duration_unit: this.bot.durationUnit
      });
      const proposalBody = proposal.proposal as { id?: string; ask_price?: number } | undefined;
      if (!proposalBody?.id || Number(proposalBody.ask_price) > Number(this.bot.stake) * 1.05) {
        await writeLog(this.bot.userId, this.bot.id, "warn", "Proposal validation failed", { proposal });
        return;
      }

      const buy = await this.client.buy(proposalBody.id, Number(proposalBody.ask_price));
      await prisma.trade.create({
        data: {
          userId: this.bot.userId,
          botId: this.bot.id,
          proposalId: proposalBody.id,
          derivContractId: String((buy.buy as { contract_id?: string } | undefined)?.contract_id ?? ""),
          symbol: this.bot.symbol,
          direction: signal.action,
          stake: Number(this.bot.stake),
          currency: this.bot.currency,
          status: env.BOT_DRY_RUN ? "DRY_RUN" : "OPEN",
          entryPrice: Number(proposalBody.ask_price),
          reason: signal.reason,
          isDryRun: env.BOT_DRY_RUN
        }
      });
      await writeLog(this.bot.userId, this.bot.id, "info", env.BOT_DRY_RUN ? "Dry-run trade recorded" : "Trade opened", { signal, buy });

      // TODO: In production, monitor proposal_open_contract until settlement and persist exact close/profit events idempotently.
      if (!env.BOT_DRY_RUN && (buy.buy as { contract_id?: string } | undefined)?.contract_id) {
        await this.client.proposalOpenContract(String((buy.buy as { contract_id?: string }).contract_id));
      }
    } finally {
      this.processing = false;
    }
  }

  private async getRiskDecision() {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const [openTrade, tradesToday, lossesToday, recentTrades] = await Promise.all([
      prisma.trade.findFirst({ where: { botId: this.bot.id, status: "OPEN" } }),
      prisma.trade.count({ where: { botId: this.bot.id, openedAt: { gte: today } } }),
      prisma.trade.findMany({ where: { botId: this.bot.id, openedAt: { gte: today }, profit: { lt: 0 } } }),
      prisma.trade.findMany({ where: { botId: this.bot.id, closedAt: { not: null } }, orderBy: { closedAt: "desc" }, take: this.bot.strategyConfig?.maxConsecutiveLosses ?? 3 })
    ]);
    const consecutiveLosses = recentTrades.findIndex((trade) => Number(trade.profit ?? 0) >= 0);
    return evaluateRisk({
      botEnabled: this.bot.isEnabled,
      botStatus: this.bot.status,
      demoOnly: this.bot.demoOnly,
      dryRun: env.BOT_DRY_RUN,
      allowLiveTrading: env.ALLOW_LIVE_TRADING,
      accountIsDemo: this.bot.derivAccount?.isDemo ?? true,
      hasOpenTrade: Boolean(openTrade),
      dailyLoss: Math.abs(lossesToday.reduce((sum, trade) => sum + Math.min(Number(trade.profit ?? 0), 0), 0)),
      tradesToday,
      consecutiveLosses: consecutiveLosses === -1 ? recentTrades.length : consecutiveLosses,
      lastTradeClosedAt: recentTrades[0]?.closedAt,
      availableBalance: null,
      stake: Number(this.bot.stake),
      maxDailyLoss: Number(this.bot.strategyConfig?.maxDailyLoss ?? 10),
      maxTradesPerDay: this.bot.strategyConfig?.maxTradesPerDay ?? 20,
      maxConsecutiveLosses: this.bot.strategyConfig?.maxConsecutiveLosses ?? 3,
      cooldownSeconds: this.bot.strategyConfig?.cooldownSeconds ?? 90
    });
  }
}

async function writeLog(userId: string, botId: string | null, level: string, message: string, meta?: unknown) {
  await prisma.botLog.create({ data: { userId, botId, level, message, meta: meta as never } }).catch((error) => {
    console.error("Failed to write bot log", error);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
