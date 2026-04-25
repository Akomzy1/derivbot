import cors from "cors";
import express, { type Request, type Response, type NextFunction } from "express";
import { prisma } from "@derivbot/db";
import { loadEnv } from "@derivbot/env";

const env = loadEnv();
const app = express();

app.use(cors());
app.use(express.json());

interface DemoRequest extends Request {
  user?: { id: string; email: string };
}

app.use(async (req: DemoRequest, _res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.upsert({
      where: { email: "demo@derivbot.local" },
      update: {},
      create: { email: "demo@derivbot.local", name: "Demo User" }
    });
    req.user = { id: user.id, email: user.email };
    next();
  } catch (error) {
    next(error);
  }
});

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV ?? "development",
    dryRun: env.BOT_DRY_RUN,
    liveTradingAllowed: env.ALLOW_LIVE_TRADING
  });
});

app.get("/api/dashboard/summary", async (req: DemoRequest, res) => {
  const today = startOfToday();
  const [bots, tradesToday, lossesToday] = await Promise.all([
    prisma.bot.findMany({ where: { userId: req.user!.id }, include: { logs: { orderBy: { createdAt: "desc" }, take: 10 } } }),
    prisma.trade.findMany({ where: { userId: req.user!.id, openedAt: { gte: today } } }),
    prisma.trade.findMany({ where: { userId: req.user!.id, openedAt: { gte: today }, profit: { lt: 0 } } })
  ]);
  const activeBots = bots.filter((bot) => bot.status === "RUNNING").length;
  const todayPnL = tradesToday.reduce((sum, trade) => sum + Number(trade.profit ?? 0), 0);
  const hasErrors = bots.some((bot) => bot.logs.some((log) => log.level === "error"));

  res.json({
    data: {
      activeBots,
      totalBots: bots.length,
      tradesToday: tradesToday.length,
      todayPnL,
      riskStatus: hasErrors ? "Needs attention" : lossesToday.length > 0 ? "Guarded" : activeBots > 0 ? "Guarded" : "Standby",
      dryRun: env.BOT_DRY_RUN,
      liveTradingAllowed: env.ALLOW_LIVE_TRADING,
      workerStatus: "placeholder"
    }
  });
});

app.get("/api/bots", async (req: DemoRequest, res) => {
  const bots = await prisma.bot.findMany({
    where: { userId: req.user!.id },
    include: {
      strategyConfig: true,
      trades: { where: { openedAt: { gte: startOfToday() } } },
      logs: { orderBy: { createdAt: "desc" }, take: 10 }
    },
    orderBy: { createdAt: "desc" }
  });
  res.json({ data: bots.map(serializeBotListItem) });
});

app.post("/api/bots", async (req: DemoRequest, res) => {
  const body = req.body as Partial<Record<string, unknown>>;
  const bot = await prisma.bot.create({
    data: {
      userId: req.user!.id,
      name: String(body.name ?? "Synthetic Momentum Breakout v1"),
      symbol: String(body.symbol ?? "1HZ100V"),
      stake: Number(body.stake ?? 1),
      currency: String(body.currency ?? "USD"),
      duration: Number(body.duration ?? 5),
      durationUnit: String(body.durationUnit ?? "t"),
      // Safety: new bots are demo-only and disabled by default. Live mode must be enabled by backend policy, not the frontend.
      demoOnly: true,
      isEnabled: false,
      status: "STOPPED",
      strategyConfig: {
        create: {
          candleSizeTicks: Number(body.candleSizeTicks ?? 20),
          emaFast: Number(body.emaFast ?? 9),
          emaMedium: Number(body.emaMedium ?? 21),
          emaTrend: Number(body.emaTrend ?? 50),
          rsiPeriod: Number(body.rsiPeriod ?? 14),
          atrPeriod: Number(body.atrPeriod ?? 14),
          breakoutLookback: Number(body.breakoutLookback ?? 5),
          cooldownSeconds: Number(body.cooldownSeconds ?? 90),
          maxTradesPerDay: Number(body.maxTradesPerDay ?? 20),
          maxDailyLoss: Number(body.maxDailyLoss ?? 10),
          maxConsecutiveLosses: Number(body.maxConsecutiveLosses ?? 3)
        }
      }
    },
    include: { strategyConfig: true }
  });
  await log(req.user!.id, bot.id, "info", "Bot created");
  res.status(201).json({ data: serializeBotDetail({ ...bot, trades: [], logs: [] }) });
});

app.get("/api/bots/:id", async (req: DemoRequest, res) => {
  const botId = param(req.params.id);
  const bot = await prisma.bot.findFirst({
    where: { id: botId, userId: req.user!.id },
    include: { strategyConfig: true, trades: { orderBy: { openedAt: "desc" }, take: 50 }, logs: { orderBy: { createdAt: "desc" }, take: 100 } }
  });
  if (!bot) return errorResponse(res, 404, "Bot not found");
  res.json({ data: serializeBotDetail(bot) });
});

app.patch("/api/bots/:id", async (req: DemoRequest, res) => {
  const botId = param(req.params.id);
  const body = req.body as Partial<Record<string, unknown>>;
  const existing = await prisma.bot.findFirst({ where: { id: botId, userId: req.user!.id } });
  if (!existing) return errorResponse(res, 404, "Bot not found");
  const bot = await prisma.bot.update({
    where: { id: existing.id },
    data: {
      name: optionalString(body.name),
      symbol: optionalString(body.symbol),
      stake: optionalNumber(body.stake),
      currency: optionalString(body.currency),
      duration: optionalNumber(body.duration),
      durationUnit: optionalString(body.durationUnit),
      demoOnly: typeof body.demoOnly === "boolean" ? body.demoOnly : undefined,
      strategyConfig: {
        upsert: {
          create: strategyConfigFromBody(body),
          update: strategyConfigFromBody(body)
        }
      }
    },
    include: { strategyConfig: true }
  });
  res.json({ data: serializeBotDetail({ ...bot, trades: [], logs: [] }) });
});

app.post("/api/bots/:id/start", async (req: DemoRequest, res) => {
  const botId = param(req.params.id);
  const existing = await prisma.bot.findFirst({ where: { id: botId, userId: req.user!.id }, include: { derivAccount: true } });
  if (!existing) return errorResponse(res, 404, "Bot not found");
  if (!env.BOT_DRY_RUN && !env.ALLOW_LIVE_TRADING) return errorResponse(res, 403, "Live trading is disabled");
  if (!env.BOT_DRY_RUN && existing.demoOnly && existing.derivAccount?.isDemo === false) {
    return errorResponse(res, 403, "Demo-only bot cannot run on a real account");
  }
  const bot = await prisma.bot.update({
    where: { id: botId },
    data: { status: "RUNNING", isEnabled: true }
  });
  await log(req.user!.id, botId, "info", "Bot start requested", { dryRun: env.BOT_DRY_RUN });
  res.json({ data: { id: bot.id, status: bot.status, isEnabled: bot.isEnabled, message: "Start requested. Worker will pick up running bots." } });
});

app.post("/api/bots/:id/stop", async (req: DemoRequest, res) => {
  const botId = param(req.params.id);
  const existing = await prisma.bot.findFirst({ where: { id: botId, userId: req.user!.id } });
  if (!existing) return errorResponse(res, 404, "Bot not found");
  const bot = await prisma.bot.update({ where: { id: existing.id }, data: { status: "STOPPED", isEnabled: false } });
  await log(req.user!.id, botId, "info", "Bot stop requested");
  res.json({ data: { id: bot.id, status: bot.status, isEnabled: bot.isEnabled, message: "Stop requested." } });
});

app.get("/api/bots/:id/trades", async (req: DemoRequest, res) => {
  const botId = param(req.params.id);
  const trades = await prisma.trade.findMany({
    where: { botId, userId: req.user!.id },
    orderBy: { openedAt: "desc" },
    take: 100
  });
  res.json({ data: trades.map(serializeTrade) });
});

app.get("/api/bots/:id/logs", async (req: DemoRequest, res) => {
  const botId = param(req.params.id);
  const logs = await prisma.botLog.findMany({
    where: { botId, userId: req.user!.id },
    orderBy: { createdAt: "desc" },
    take: 200
  });
  res.json({ data: logs.map(serializeLog) });
});

app.get("/api/symbols", (_req, res) => {
  // TODO: Use Deriv active_symbols when a user has authorized a token and cache results safely.
  res.json({
    data: [
      { symbol: "1HZ100V", displayName: "Volatility 100 (1s) Index", market: "synthetic_index", enabled: true },
      { symbol: "1HZ75V", displayName: "Volatility 75 (1s) Index", market: "synthetic_index", enabled: true },
      { symbol: "R_100", displayName: "Volatility 100 Index", market: "synthetic_index", enabled: true }
    ]
  });
});

app.post("/api/deriv/connect-token", async (req: DemoRequest, res) => {
  const token = String((req.body as { token?: string }).token ?? "");
  if (token.length < 8) return errorResponse(res, 400, "Token is required");
  // TODO: Replace this placeholder with envelope encryption and a KMS-backed key before production.
  const tokenCiphertext = Buffer.from(token, "utf8").toString("base64");
  const account = await prisma.derivAccount.upsert({
    where: { id: "demo-deriv-account" },
    update: { userId: req.user!.id, tokenCiphertext, tokenLast4: token.slice(-4), isDemo: true },
    create: { id: "demo-deriv-account", userId: req.user!.id, label: "Demo Deriv Account", tokenCiphertext, tokenLast4: token.slice(-4), isDemo: true }
  });
  res.json({ data: { ok: true, accountId: account.id, tokenLast4: account.tokenLast4 } });
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error);
  errorResponse(res, 500, error instanceof Error ? error.message : "Unexpected error");
});

app.listen(env.API_PORT, () => {
  console.log(`API listening on http://localhost:${env.API_PORT}`);
});

async function log(userId: string, botId: string | null, level: string, message: string, meta?: unknown) {
  await prisma.botLog.create({ data: { userId, botId, level, message, meta: meta as never } });
}

function startOfToday() {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return today;
}

function serializeBotListItem(bot: any) {
  const todayPnL = (bot.trades ?? []).reduce((sum: number, trade: any) => sum + Number(trade.profit ?? 0), 0);
  return {
    id: bot.id,
    name: bot.name,
    status: bot.status,
    symbol: bot.symbol,
    strategyName: "Synthetic Momentum Breakout v1",
    mode: env.BOT_DRY_RUN ? "Dry Run" : bot.demoOnly ? "Demo" : "Live",
    stake: String(bot.stake),
    currency: bot.currency,
    duration: bot.duration,
    durationUnit: bot.durationUnit,
    demoOnly: bot.demoOnly,
    tradesToday: (bot.trades ?? []).length,
    todayPnL,
    riskStatus: getRiskStatus(bot),
    createdAt: bot.createdAt,
    updatedAt: bot.updatedAt
  };
}

function serializeBotDetail(bot: any) {
  return {
    id: bot.id,
    name: bot.name,
    status: bot.status,
    symbol: bot.symbol,
    strategyName: "Synthetic Momentum Breakout v1",
    mode: env.BOT_DRY_RUN ? "Dry Run" : bot.demoOnly ? "Demo" : "Live",
    stake: String(bot.stake),
    currency: bot.currency,
    duration: bot.duration,
    durationUnit: bot.durationUnit,
    demoOnly: bot.demoOnly,
    isEnabled: bot.isEnabled,
    strategyConfig: bot.strategyConfig,
    riskConfig: bot.strategyConfig
      ? {
          cooldownSeconds: bot.strategyConfig.cooldownSeconds,
          maxTradesPerDay: bot.strategyConfig.maxTradesPerDay,
          maxDailyLoss: String(bot.strategyConfig.maxDailyLoss),
          maxConsecutiveLosses: bot.strategyConfig.maxConsecutiveLosses,
          oneOpenTradeAtATime: true,
          dryRun: env.BOT_DRY_RUN,
          liveTradingAllowed: env.ALLOW_LIVE_TRADING
        }
      : null,
    trades: (bot.trades ?? []).map(serializeTrade),
    logs: (bot.logs ?? []).map(serializeLog),
    createdAt: bot.createdAt,
    updatedAt: bot.updatedAt
  };
}

function serializeTrade(trade: any) {
  return {
    id: trade.id,
    botId: trade.botId,
    symbol: trade.symbol,
    direction: trade.direction,
    contractType: "Rise/Fall",
    stake: String(trade.stake),
    currency: trade.currency,
    status: trade.status,
    result: trade.reason ?? trade.status,
    profit: trade.profit == null ? null : String(trade.profit),
    reason: trade.reason,
    proposalId: trade.proposalId,
    derivContractId: trade.derivContractId,
    isDryRun: trade.isDryRun,
    openedAt: trade.openedAt,
    closedAt: trade.closedAt,
    createdAt: trade.createdAt,
    updatedAt: trade.updatedAt
  };
}

function serializeLog(logItem: any) {
  return {
    id: logItem.id,
    botId: logItem.botId,
    level: logItem.level,
    message: logItem.message,
    meta: logItem.meta,
    createdAt: logItem.createdAt
  };
}

function getRiskStatus(bot: any) {
  if ((bot.logs ?? []).some((logItem: any) => logItem.level === "error")) return "Needs attention";
  if ((bot.logs ?? []).some((logItem: any) => String(logItem.message).toLowerCase().includes("cooldown"))) return "Cooling down";
  if (bot.status !== "RUNNING") return "Stopped";
  return "Guarded";
}

function errorResponse(res: Response, status: number, message: string) {
  return res.status(status).json({ error: { status, message } });
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function optionalNumber(value: unknown): number | undefined {
  return value === undefined ? undefined : Number(value);
}

function strategyConfigFromBody(body: Partial<Record<string, unknown>>) {
  return {
    candleSizeTicks: optionalNumber(body.candleSizeTicks),
    emaFast: optionalNumber(body.emaFast),
    emaMedium: optionalNumber(body.emaMedium),
    emaTrend: optionalNumber(body.emaTrend),
    rsiPeriod: optionalNumber(body.rsiPeriod),
    atrPeriod: optionalNumber(body.atrPeriod),
    breakoutLookback: optionalNumber(body.breakoutLookback),
    cooldownSeconds: optionalNumber(body.cooldownSeconds),
    maxTradesPerDay: optionalNumber(body.maxTradesPerDay),
    maxDailyLoss: optionalNumber(body.maxDailyLoss),
    maxConsecutiveLosses: optionalNumber(body.maxConsecutiveLosses)
  };
}
