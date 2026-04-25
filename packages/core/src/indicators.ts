export interface Candle {
  open: number;
  high: number;
  low: number;
  close: number;
  ticks: number;
  startEpoch: number;
  endEpoch: number;
}

export function ema(values: number[], period: number): number[] {
  if (period <= 0) throw new Error("EMA period must be positive");
  if (values.length === 0) return [];
  const multiplier = 2 / (period + 1);
  const output: number[] = [values[0] ?? 0];
  for (let index = 1; index < values.length; index += 1) {
    output.push(((values[index] ?? 0) - (output[index - 1] ?? 0)) * multiplier + (output[index - 1] ?? 0));
  }
  return output;
}

export function rsi(values: number[], period: number): number[] {
  if (period <= 0) throw new Error("RSI period must be positive");
  if (values.length < 2) return [];
  const output = Array<number>(values.length).fill(50);
  let gain = 0;
  let loss = 0;
  for (let index = 1; index <= period && index < values.length; index += 1) {
    const change = (values[index] ?? 0) - (values[index - 1] ?? 0);
    gain += Math.max(change, 0);
    loss += Math.max(-change, 0);
  }
  gain /= period;
  loss /= period;
  for (let index = period + 1; index < values.length; index += 1) {
    const change = (values[index] ?? 0) - (values[index - 1] ?? 0);
    gain = (gain * (period - 1) + Math.max(change, 0)) / period;
    loss = (loss * (period - 1) + Math.max(-change, 0)) / period;
    if (loss === 0) {
      output[index] = 100;
    } else {
      const relativeStrength = gain / loss;
      output[index] = 100 - 100 / (1 + relativeStrength);
    }
  }
  return output;
}

export function atr(candles: Candle[], period: number): number[] {
  if (period <= 0) throw new Error("ATR period must be positive");
  if (candles.length === 0) return [];
  const trueRanges = candles.map((candle, index) => {
    const previousClose = candles[index - 1]?.close ?? candle.close;
    return Math.max(candle.high - candle.low, Math.abs(candle.high - previousClose), Math.abs(candle.low - previousClose));
  });
  return ema(trueRanges, period);
}
