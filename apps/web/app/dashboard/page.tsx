import { Badge, Card, LinkButton, PageHeader, StatCard } from "../../components/ui/primitives";
import { BotLogsPanel, type BotLogRow } from "../../components/data/bot-logs-panel";
import { PerformanceChart } from "../../components/data/performance-chart";
import { RiskStatusPanel } from "../../components/data/risk-status-panel";
import { TradeHistoryTable, type TradeHistoryRow } from "../../components/data/trade-history-table";
import { isToday, sampleLogs, samplePerformance, sampleTrades, sumProfit, type DashboardBot, type DashboardLog, type DashboardTrade } from "../../lib/dashboard-data";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default async function DashboardPage() {
  const bots = await getJson<DashboardBot[]>("/api/bots", []);
  const activeBots = bots.filter((bot) => bot.status === "RUNNING").length;
  const realTrades = await getTradesForBots(bots);
  const realLogs = await getLogsForBots(bots);
  const trades = realTrades.length > 0 ? realTrades : sampleTrades;
  const logs = realLogs.length > 0 ? realLogs : sampleLogs;
  const todayTrades = trades.filter((trade) => isToday(trade.openedAt));
  const todayProfit = sumProfit(todayTrades);
  const riskStatus = activeBots > 0 ? "Guarded" : "Standby";

  return (
    <div className="grid gap-6">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <PageHeader
          eyebrow="Overview"
          title="Trading Automation Dashboard"
          description="Demo-first control room for monitoring Deriv bot activity, simulated execution, and risk status. Dry-run mode remains visible and enabled by default."
        />
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="danger">Demo / Dry Run</Badge>
          <LinkButton href="/bots/new">Create Bot</LinkButton>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active Bots" value={String(activeBots)} detail={`${bots.length} configured`} tone={activeBots > 0 ? "success" : "warning"} />
        <StatCard label="Trades Today" value={String(todayTrades.length)} detail={realTrades.length > 0 ? "From API data" : "Sample preview data"} tone="info" />
        <StatCard label="Today's P/L" value={`${todayProfit >= 0 ? "+" : ""}${todayProfit.toFixed(2)} USD`} detail="Simulated/live based on available data" tone={todayProfit >= 0 ? "success" : "danger"} />
        <StatCard label="Risk Status" value={riskStatus} detail="Dry-run and limits visible" tone={riskStatus === "Guarded" ? "success" : "warning"} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <BotHealthPanel activeBots={activeBots} />
        <PerformanceChart values={samplePerformance} title="Performance Preview" usingSample={realTrades.length === 0} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <div className="mb-5">
            <h2 className="text-lg font-semibold">Recent Trades</h2>
            <p className="mt-1 text-sm text-muted-foreground">Latest simulated or recorded trade activity.</p>
          </div>
          <TradeHistoryTable rows={toTradeRows(trades.slice(0, 6))} usingSample={realTrades.length === 0} />
        </Card>
        <Card>
          <div className="mb-5">
            <h2 className="text-lg font-semibold">Recent Activity</h2>
            <p className="mt-1 text-sm text-muted-foreground">Bot events, risk blocks, proposals, and monitoring updates.</p>
          </div>
          <BotLogsPanel logs={toLogRows(logs.slice(0, 8))} usingSample={realLogs.length === 0} />
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_420px]">
        <div id="risk" className="scroll-mt-28">
          <RiskStatusPanel data={{ dailyLossUsed: Math.abs(Math.min(todayProfit, 0)), maxDailyLoss: 10, tradesUsedToday: todayTrades.length, maxTradesPerDay: 20, consecutiveLosses: 0, maxConsecutiveLosses: 3, cooldownActive: logs.some((log) => log.message.toLowerCase().includes("cooldown")) }} />
        </div>
        <Card>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Create a Bot</h2>
              <p className="mt-1 text-sm text-muted-foreground">Add a dry-run configuration for the worker to pick up.</p>
            </div>
            <Badge variant="warning">Demo-first</Badge>
          </div>
          <div className="mt-5 rounded-lg border border-dashed border-border bg-white/[0.035] p-5">
            <p className="text-sm leading-6 text-muted-foreground">Use the guided setup flow to create a dry-run bot with validation and a final safety review.</p>
            <LinkButton href="/bots/new" variant="secondary" className="mt-4">Open Create Flow</LinkButton>
          </div>
        </Card>
      </div>
    </div>
  );
}

function BotHealthPanel({ activeBots }: { activeBots: number }) {
  const rows = [
    ["Deriv connection", activeBots > 0 ? "Watching" : "Standby", activeBots > 0 ? "success" : "warning"],
    ["Worker status", activeBots > 0 ? "Expected active" : "Waiting for bot", activeBots > 0 ? "success" : "warning"],
    ["Database status", "Configured", "info"],
    ["Last tick received", "Placeholder", "default"]
  ] as const;

  return (
    <Card>
      <div className="mb-5">
        <h2 className="text-lg font-semibold">Bot Health</h2>
        <p className="mt-1 text-sm text-muted-foreground">Operational readiness indicators for the local MVP.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {rows.map(([label, value, tone]) => (
          <div key={label} className="rounded-lg border border-border bg-white/[0.035] p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">{label}</p>
              <Badge variant={tone}>{value}</Badge>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function toTradeRows(trades: DashboardTrade[]): TradeHistoryRow[] {
  return trades.map((trade) => ({
    id: trade.id,
    time: trade.openedAt,
    botName: trade.isSample ? "Sample Bot" : "Deriv Bot",
    symbol: trade.symbol,
    direction: trade.direction,
    contractType: "Rise/Fall",
    stake: String(trade.stake),
    currency: trade.currency,
    result: trade.result,
    profit: trade.profit,
    mode: trade.isSample ? "Sample" : trade.isDryRun ? "Dry Run" : "Live",
    reason: trade.result,
    status: trade.status
  }));
}

function toLogRows(logs: DashboardLog[]): BotLogRow[] {
  return logs.map((log) => ({ id: log.id, timestamp: log.createdAt, severity: log.level, message: log.message, botName: log.isSample ? "Sample Bot" : "Deriv Bot" }));
}

async function getTradesForBots(bots: DashboardBot[]): Promise<DashboardTrade[]> {
  const trades = await Promise.all(
    bots.slice(0, 5).map(async (bot) => {
      const items = await getJson<Array<Omit<DashboardTrade, "result"> & { reason?: string | null }>>(`/api/bots/${bot.id}/trades`, []);
      return items.map((trade) => ({ ...trade, result: trade.reason ?? trade.status }));
    })
  );
  return trades.flat().sort((a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime());
}

async function getLogsForBots(bots: DashboardBot[]): Promise<DashboardLog[]> {
  const logs = await Promise.all(bots.slice(0, 5).map((bot) => getJson<DashboardLog[]>(`/api/bots/${bot.id}/logs`, [])));
  return logs.flat().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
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
