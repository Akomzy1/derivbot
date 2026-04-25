import { Alert, Badge, Card, ErrorState, PageHeader, StatCard } from "../../../components/ui/primitives";
import { BotLogsPanel } from "../../../components/data/bot-logs-panel";
import { RiskStatusPanel } from "../../../components/data/risk-status-panel";
import { TradeHistoryTable } from "../../../components/data/trade-history-table";
import { sampleSignals } from "../../../lib/bot-management-data";
import { isToday, sumProfit, type DashboardLog, type DashboardTrade } from "../../../lib/dashboard-data";
import { BotActions } from "../../ui";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default async function BotPage({ params }: { params: { id: string } }) {
  const bot = await getJson<BotDetail | null>(`/api/bots/${params.id}`, null);
  if (!bot) return <ErrorState message="Bot not found or API unavailable." />;

  const trades = bot.trades.map((trade) => ({ ...trade, result: trade.reason ?? trade.status }));
  const todayTrades = trades.filter((trade) => isToday(trade.openedAt));
  const todayProfit = sumProfit(todayTrades);
  const config = bot.strategyConfig ?? {};

  return (
    <div className="grid gap-6">
      <Alert>
        This bot is configured for DEMO / DRY RUN by default. Starting it may activate local automation in the worker, but live trading remains disabled unless explicitly configured outside this UI.
      </Alert>
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <PageHeader
          eyebrow={bot.symbol}
          title={bot.name}
          description="Inspect strategy configuration, risk limits, recent signals, trades, and operational logs."
        />
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={bot.status === "RUNNING" ? "success" : "warning"}>{bot.status}</Badge>
          <Badge variant="danger">Demo / Dry Run</Badge>
          <BotActions id={bot.id} status={bot.status} />
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Symbol" value={bot.symbol} detail="Deriv market" tone="info" />
        <StatCard label="Strategy" value="SMB v1" detail="Synthetic Momentum Breakout" tone="info" />
        <StatCard label="Stake" value={`${String(bot.stake)} ${bot.currency}`} detail={`${bot.duration}${bot.durationUnit} duration`} tone="warning" />
        <StatCard label="Trades Today" value={String(todayTrades.length)} detail={`${todayProfit >= 0 ? "+" : ""}${todayProfit.toFixed(2)} USD P/L`} tone={todayProfit >= 0 ? "success" : "danger"} />
        <StatCard label="Max Daily Loss" value={`${String(config.maxDailyLoss ?? 10)} ${bot.currency}`} detail="Risk limit" tone="danger" />
        <StatCard label="Cooldown" value={`${String(config.cooldownSeconds ?? 90)}s`} detail="After trade/loss" tone="warning" />
        <StatCard label="Mode" value={bot.demoOnly === false ? "Demo" : "Dry Run"} detail="Live disabled by default" tone="danger" />
        <StatCard label="Risk Status" value={bot.status === "RUNNING" ? "Guarded" : "Stopped"} detail="Checked before proposals" tone={bot.status === "RUNNING" ? "success" : "warning"} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <ConfigPanel
          title="Indicator Settings"
          description="Trend, momentum, volatility, and breakout inputs used by the strategy signal."
          items={[
            ["Candle size", `${String(config.candleSizeTicks ?? 20)} ticks`],
            ["EMA fast", String(config.emaFast ?? 9)],
            ["EMA medium", String(config.emaMedium ?? 21)],
            ["EMA trend", String(config.emaTrend ?? 50)],
            ["RSI period", String(config.rsiPeriod ?? 14)],
            ["ATR period", String(config.atrPeriod ?? 14)],
            ["Breakout lookback", String(config.breakoutLookback ?? 5)]
          ]}
        />
        <ConfigPanel
          title="Risk Settings"
          description="Limits checked by the worker before proposal validation and any guarded buy call."
          items={[
            ["Max trades/day", String(config.maxTradesPerDay ?? 20)],
            ["Max daily loss", `${String(config.maxDailyLoss ?? 10)} ${bot.currency}`],
            ["Max loss streak", String(config.maxConsecutiveLosses ?? 3)],
            ["Cooldown", `${String(config.cooldownSeconds ?? 90)} seconds`],
            ["Demo only", bot.demoOnly === false ? "No" : "Yes"],
            ["Execution", "Dry-run default"]
          ]}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <RecentSignals />
        <Card>
          <div className="mb-5">
            <h2 className="text-lg font-semibold">Trades</h2>
            <p className="mt-1 text-sm text-muted-foreground">Recorded dry-run or monitored contract activity.</p>
          </div>
          <TradeHistoryTable rows={trades.map((trade) => ({
            id: trade.id,
            time: trade.openedAt,
            botName: bot.name,
            symbol: trade.symbol,
            direction: trade.direction,
            contractType: "Rise/Fall",
            stake: String(trade.stake),
            currency: trade.currency,
            result: trade.reason ?? trade.status,
            profit: trade.profit ?? null,
            mode: trade.isDryRun === false ? "Live" : "Dry Run",
            reason: trade.reason ?? "Strategy signal",
            status: trade.status
          }))} />
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
        <RiskStatusPanel data={{
          dailyLossUsed: Math.abs(Math.min(todayProfit, 0)),
          maxDailyLoss: Number(config.maxDailyLoss ?? 10),
          tradesUsedToday: todayTrades.length,
          maxTradesPerDay: Number(config.maxTradesPerDay ?? 20),
          consecutiveLosses: 0,
          maxConsecutiveLosses: Number(config.maxConsecutiveLosses ?? 3),
          cooldownActive: bot.logs.some((log) => log.message.toLowerCase().includes("cooldown"))
        }} />
        <Card>
          <div className="mb-5">
            <h2 className="text-lg font-semibold">Logs</h2>
            <p className="mt-1 text-sm text-muted-foreground">Timestamped bot events and worker messages.</p>
          </div>
          <BotLogsPanel logs={bot.logs.map((log) => ({ id: log.id, timestamp: log.createdAt, severity: log.level, message: log.message, botName: bot.name }))} />
        </Card>
      </div>
    </div>
  );
}

function ConfigPanel({ title, description, items }: { title: string; description: string; items: Array<[string, string]> }) {
  return (
    <Card>
      <div className="mb-5">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map(([label, value]) => (
          <div key={label} className="rounded-md border border-border bg-white/[0.035] p-3">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 text-sm font-semibold text-slate-100">{value}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function RecentSignals() {
  return (
    <Card>
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Recent Signals</h2>
          <p className="mt-1 text-sm text-muted-foreground">Sample signal trail until backend signal storage is added.</p>
        </div>
        <Badge variant="warning">Mock</Badge>
      </div>
      <div className="grid gap-3">
        {sampleSignals.map((signal) => (
          <div key={signal.id} className="rounded-lg border border-border bg-white/[0.035] p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={signal.status === "Accepted" ? "success" : "warning"}>{signal.status}</Badge>
              <Badge variant={signal.action === "CALL" ? "success" : signal.action === "PUT" ? "danger" : "default"}>{signal.action}</Badge>
              <span className="text-xs text-muted-foreground">{new Date(signal.createdAt).toLocaleTimeString()}</span>
            </div>
            <p className="mt-2 text-sm text-slate-200">{signal.reason}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

async function getJson<T>(path: string, fallback: T): Promise<T> {
  try {
    const response = await fetch(`${apiUrl}${path}`, { cache: "no-store" });
    if (!response.ok) return fallback;
    const json = await response.json();
    return (json && typeof json === "object" && "data" in json ? json.data : json) as T;
  } catch {
    return fallback;
  }
}

interface BotDetail {
  id: string;
  name: string;
  symbol: string;
  status: string;
  stake: string;
  currency: string;
  duration: number;
  durationUnit: string;
  demoOnly?: boolean;
  strategyConfig?: Record<string, number | string>;
  trades: Array<DashboardTrade & { reason?: string | null }>;
  logs: DashboardLog[];
}
