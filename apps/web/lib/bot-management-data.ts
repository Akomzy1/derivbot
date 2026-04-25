import { isToday, sampleLogs, sampleTrades, sumProfit, type DashboardBot, type DashboardLog, type DashboardTrade } from "./dashboard-data";

export interface BotSummary extends DashboardBot {
  strategyName: string;
  mode: "Demo" | "Live" | "Dry Run";
  todayProfit: number;
  tradesToday: number;
  riskStatus: "Guarded" | "Cooling down" | "Stopped" | "Needs attention";
  trades: DashboardTrade[];
  logs: DashboardLog[];
}

export const sampleSignals = [
  { id: "signal-1", action: "CALL", status: "Accepted", reason: "Bullish momentum breakout", createdAt: new Date(Date.now() - 16 * 60_000).toISOString() },
  { id: "signal-2", action: "NO_TRADE", status: "Rejected", reason: "No breakout confirmation", createdAt: new Date(Date.now() - 31 * 60_000).toISOString() },
  { id: "signal-3", action: "PUT", status: "Rejected", reason: "Cooldown active", createdAt: new Date(Date.now() - 48 * 60_000).toISOString() },
  { id: "signal-4", action: "CALL", status: "Rejected", reason: "Risk limit check pending", createdAt: new Date(Date.now() - 64 * 60_000).toISOString() }
];

export function toBotSummary(bot: DashboardBot, trades: DashboardTrade[], logs: DashboardLog[]): BotSummary {
  const todayTrades = trades.filter((trade) => isToday(trade.openedAt));
  return {
    ...bot,
    strategyName: "Synthetic Momentum Breakout v1",
    mode: bot.demoOnly ? "Dry Run" : "Demo",
    todayProfit: sumProfit(todayTrades),
    tradesToday: todayTrades.length,
    riskStatus: getRiskStatus(bot, logs),
    trades,
    logs
  };
}

export function sampleBotSummaries(): BotSummary[] {
  return [
    toBotSummary(
      { id: "sample-bot-1", name: "Momentum Breakout Demo", symbol: "1HZ100V", status: "RUNNING", stake: "1.00", currency: "USD", demoOnly: true },
      sampleTrades,
      sampleLogs
    ),
    toBotSummary(
      { id: "sample-bot-2", name: "Conservative Volatility Watch", symbol: "R_100", status: "STOPPED", stake: "1.00", currency: "USD", demoOnly: true },
      [],
      [{ id: "sample-log-2", level: "info", message: "Bot stopped by user", createdAt: new Date(Date.now() - 2 * 60 * 60_000).toISOString(), isSample: true }]
    )
  ];
}

function getRiskStatus(bot: DashboardBot, logs: DashboardLog[]): BotSummary["riskStatus"] {
  if (logs.some((log) => log.level === "error")) return "Needs attention";
  if (logs.some((log) => log.message.toLowerCase().includes("cooldown"))) return "Cooling down";
  if (bot.status !== "RUNNING") return "Stopped";
  return "Guarded";
}
