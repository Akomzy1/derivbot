import { describe, expect, it } from "vitest";
import { DerivWebSocketClient } from "@derivbot/deriv";
import { atr, ema, rsi, evaluateRisk, evaluateSyntheticMomentumBreakout, type Candle, type StrategyConfig } from "../src/index.js";

const config: StrategyConfig = {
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

describe("indicators", () => {
  it("calculates EMA", () => {
    const values = ema([1, 2, 3, 4, 5], 3);
    expect(values.at(-1)).toBeCloseTo(4.0625);
  });

  it("calculates RSI", () => {
    const values = rsi([1, 2, 3, 2, 4, 5, 6, 7, 8, 7, 9, 10, 11, 12, 13, 14], 14);
    expect(values.at(-1)).toBeGreaterThan(70);
  });

  it("calculates ATR", () => {
    const values = atr(makeCandles(60, "up"), 14);
    expect(values.at(-1)).toBeGreaterThan(0);
  });
});

describe("Synthetic Momentum Breakout v1", () => {
  it("returns a bullish signal", () => {
    const candles = makeCandles(60, "up");
    candles.push(candle(200, 205, 199, 204, 61));
    const signal = evaluateSyntheticMomentumBreakout(candles, config);
    expect(signal.action).toBe("CALL");
  });

  it("returns a bearish signal", () => {
    const candles = makeCandles(60, "down");
    candles.push(candle(20, 21, 15, 16, 61));
    const signal = evaluateSyntheticMomentumBreakout(candles, config);
    expect(signal.action).toBe("PUT");
  });

  it("returns no trade", () => {
    const signal = evaluateSyntheticMomentumBreakout(makeCandles(60, "flat"), config);
    expect(signal.action).toBe("NO_TRADE");
  });
});

describe("risk", () => {
  it("blocks by daily loss", () => {
    const decision = evaluateRisk(baseRisk({ dailyLoss: 10 }));
    expect(decision.allowed).toBe(false);
    expect(decision.reasons).toContain("Daily loss limit reached");
  });

  it("blocks by cooldown", () => {
    const decision = evaluateRisk(baseRisk({ lastTradeClosedAt: new Date() }));
    expect(decision.allowed).toBe(false);
    expect(decision.reasons).toContain("Cooldown is active");
  });

  it("prevents buy in dry-run", async () => {
    const client = new DerivWebSocketClient({ url: "wss://example.invalid", dryRun: true, allowLiveTrading: false });
    const result = await client.buy("proposal-id", 1);
    expect(result.dry_run).toBe(true);
  });
});

function baseRisk(overrides = {}) {
  return {
    botEnabled: true,
    botStatus: "RUNNING",
    demoOnly: true,
    dryRun: true,
    allowLiveTrading: false,
    accountIsDemo: true,
    hasOpenTrade: false,
    dailyLoss: 0,
    tradesToday: 0,
    consecutiveLosses: 0,
    availableBalance: 100,
    stake: 1,
    maxDailyLoss: 10,
    maxTradesPerDay: 20,
    maxConsecutiveLosses: 3,
    cooldownSeconds: 90,
    ...overrides
  };
}

function makeCandles(count: number, mode: "up" | "down" | "flat"): Candle[] {
  return Array.from({ length: count }, (_, index) => {
    const base = mode === "up" ? 100 + index : mode === "down" ? 100 - index : 100;
    return candle(base, base + 1, base - 1, base + (mode === "down" ? -0.4 : mode === "up" ? 0.4 : 0), index);
  });
}

function candle(open: number, high: number, low: number, close: number, index: number): Candle {
  return { open, high, low, close, ticks: 20, startEpoch: index * 20, endEpoch: index * 20 + 19 };
}
