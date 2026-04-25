export interface DashboardBot {
  id: string;
  name: string;
  symbol: string;
  status: string;
  stake: string;
  currency: string;
  demoOnly: boolean;
}

export interface DashboardTrade {
  id: string;
  symbol: string;
  direction: string;
  stake: string;
  currency: string;
  status: string;
  result: string;
  profit: string | null;
  openedAt: string;
  isDryRun?: boolean;
  isSample?: boolean;
}

export interface DashboardLog {
  id: string;
  level: string;
  message: string;
  createdAt: string;
  isSample?: boolean;
}

export const sampleTrades: DashboardTrade[] = [
  { id: "sample-1", symbol: "1HZ100V", direction: "CALL", stake: "1.00", currency: "USD", status: "DRY_RUN", result: "Simulated", profit: "0.42", openedAt: new Date(Date.now() - 18 * 60_000).toISOString(), isSample: true },
  { id: "sample-2", symbol: "1HZ100V", direction: "PUT", stake: "1.00", currency: "USD", status: "BLOCKED", result: "Risk rejected", profit: null, openedAt: new Date(Date.now() - 43 * 60_000).toISOString(), isSample: true },
  { id: "sample-3", symbol: "R_100", direction: "CALL", stake: "1.00", currency: "USD", status: "DRY_RUN", result: "Simulated", profit: "-0.31", openedAt: new Date(Date.now() - 78 * 60_000).toISOString(), isSample: true }
];

export const sampleLogs: DashboardLog[] = [
  { id: "log-1", level: "info", message: "Bot started in dry-run mode", createdAt: new Date(Date.now() - 8 * 60_000).toISOString(), isSample: true },
  { id: "log-2", level: "warn", message: "Signal rejected by risk: cooldown active", createdAt: new Date(Date.now() - 18 * 60_000).toISOString(), isSample: true },
  { id: "log-3", level: "info", message: "Dry-run proposal created for 1HZ100V", createdAt: new Date(Date.now() - 27 * 60_000).toISOString(), isSample: true },
  { id: "log-4", level: "info", message: "Trade monitored and recorded", createdAt: new Date(Date.now() - 39 * 60_000).toISOString(), isSample: true },
  { id: "log-5", level: "warn", message: "Cooldown active before next signal", createdAt: new Date(Date.now() - 51 * 60_000).toISOString(), isSample: true }
];

export const samplePerformance = [0, 0.18, -0.06, 0.22, 0.41, 0.28, 0.53, 0.47, 0.62, 0.5, 0.71, 0.64];

export function isToday(value: string) {
  const date = new Date(value);
  const now = new Date();
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
}

export function sumProfit(trades: DashboardTrade[]) {
  return trades.reduce((sum, trade) => sum + Number(trade.profit ?? 0), 0);
}
