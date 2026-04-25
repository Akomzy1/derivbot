export interface RiskInput {
  botEnabled: boolean;
  botStatus: string;
  demoOnly: boolean;
  dryRun: boolean;
  allowLiveTrading: boolean;
  accountIsDemo: boolean;
  hasOpenTrade: boolean;
  dailyLoss: number;
  tradesToday: number;
  consecutiveLosses: number;
  lastTradeClosedAt?: Date | null;
  availableBalance?: number | null;
  stake: number;
  maxDailyLoss: number;
  maxTradesPerDay: number;
  maxConsecutiveLosses: number;
  cooldownSeconds: number;
}

export interface RiskDecision {
  allowed: boolean;
  dryRun: boolean;
  reasons: string[];
}

export function evaluateRisk(input: RiskInput): RiskDecision {
  const reasons: string[] = [];
  if (!input.botEnabled || input.botStatus !== "RUNNING") reasons.push("Bot is disabled or not running");
  if (input.hasOpenTrade) reasons.push("Existing open trade");
  if (input.dailyLoss >= input.maxDailyLoss) reasons.push("Daily loss limit reached");
  if (input.tradesToday >= input.maxTradesPerDay) reasons.push("Max trades per day reached");
  if (input.consecutiveLosses >= input.maxConsecutiveLosses) reasons.push("Max consecutive losses reached");
  if (input.lastTradeClosedAt) {
    const secondsSinceTrade = (Date.now() - input.lastTradeClosedAt.getTime()) / 1000;
    if (secondsSinceTrade < input.cooldownSeconds) reasons.push("Cooldown is active");
  }
  if (input.availableBalance != null && input.availableBalance < input.stake) reasons.push("Insufficient balance");
  if (!input.dryRun && !input.allowLiveTrading) reasons.push("Live trading is globally disabled");
  if (!input.dryRun && input.demoOnly && !input.accountIsDemo) reasons.push("Bot is demo-only but account is not demo");

  return {
    allowed: reasons.length === 0,
    dryRun: input.dryRun,
    reasons
  };
}
