import type { Candle } from "./indicators.js";
import { atr, ema, rsi } from "./indicators.js";

export interface StrategyConfig {
  candleSizeTicks: number;
  emaFast: number;
  emaMedium: number;
  emaTrend: number;
  rsiPeriod: number;
  atrPeriod: number;
  breakoutLookback: number;
  cooldownSeconds: number;
  maxTradesPerDay: number;
  maxDailyLoss: number;
  maxConsecutiveLosses: number;
}

export interface StrategySignal {
  action: "CALL" | "PUT" | "NO_TRADE";
  reason: string;
  confidence: number;
  indicators?: Record<string, number>;
}

export const defaultStrategyConfig: StrategyConfig = {
  candleSizeTicks: 20,
  emaFast: 9,
  emaMedium: 21,
  emaTrend: 50,
  rsiPeriod: 14,
  atrPeriod: 14,
  breakoutLookback: 5,
  cooldownSeconds: 90,
  maxTradesPerDay: 20,
  maxDailyLoss: 10,
  maxConsecutiveLosses: 3
};

export function evaluateSyntheticMomentumBreakout(candles: Candle[], config: StrategyConfig): StrategySignal {
  const minimumCandles = Math.max(config.emaTrend, config.rsiPeriod, config.atrPeriod) + config.breakoutLookback + 2;
  if (candles.length < minimumCandles) {
    return { action: "NO_TRADE", reason: `Need at least ${minimumCandles} candles`, confidence: 0 };
  }

  const closes = candles.map((candle) => candle.close);
  const fast = last(ema(closes, config.emaFast));
  const medium = last(ema(closes, config.emaMedium));
  const trend = last(ema(closes, config.emaTrend));
  const currentRsi = last(rsi(closes, config.rsiPeriod));
  const currentAtr = last(atr(candles, config.atrPeriod));
  const latest = candles[candles.length - 1];
  const previous = candles.slice(-(config.breakoutLookback + 1), -1);
  const recentHigh = Math.max(...previous.map((candle) => candle.high));
  const recentLow = Math.min(...previous.map((candle) => candle.low));

  if (!latest || !Number.isFinite(currentAtr) || currentAtr <= 0) {
    return { action: "NO_TRADE", reason: "ATR is not ready", confidence: 0 };
  }

  const indicators = { emaFast: fast, emaMedium: medium, emaTrend: trend, rsi: currentRsi, atr: currentAtr, recentHigh, recentLow };
  const bullish = latest.close > recentHigh && fast > medium && medium > trend && currentRsi >= 55;
  if (bullish) {
    return { action: "CALL", reason: "Bullish momentum breakout above recent high", confidence: 0.72, indicators };
  }

  const bearish = latest.close < recentLow && fast < medium && medium < trend && currentRsi <= 45;
  if (bearish) {
    return { action: "PUT", reason: "Bearish momentum breakout below recent low", confidence: 0.72, indicators };
  }

  return { action: "NO_TRADE", reason: "No valid momentum breakout", confidence: 0, indicators };
}

function last(values: number[]): number {
  return values[values.length - 1] ?? 0;
}
