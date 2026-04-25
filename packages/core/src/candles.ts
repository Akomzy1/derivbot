import type { Candle } from "./indicators.js";

export interface Tick {
  epoch: number;
  quote: number;
}

export class TickCandleBuilder {
  private current: Candle | null = null;

  constructor(private readonly candleSizeTicks: number) {
    if (candleSizeTicks <= 0) throw new Error("candleSizeTicks must be positive");
  }

  addTick(tick: Tick): Candle | null {
    if (!this.current) {
      this.current = {
        open: tick.quote,
        high: tick.quote,
        low: tick.quote,
        close: tick.quote,
        ticks: 1,
        startEpoch: tick.epoch,
        endEpoch: tick.epoch
      };
      return null;
    }

    this.current.high = Math.max(this.current.high, tick.quote);
    this.current.low = Math.min(this.current.low, tick.quote);
    this.current.close = tick.quote;
    this.current.ticks += 1;
    this.current.endEpoch = tick.epoch;

    if (this.current.ticks < this.candleSizeTicks) return null;
    const completed = this.current;
    this.current = null;
    return completed;
  }
}
