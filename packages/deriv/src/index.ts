import WebSocket from "ws";

export type DerivMessage = Record<string, unknown>;

export interface DerivClientOptions {
  url: string;
  dryRun: boolean;
  allowLiveTrading: boolean;
  reconnect?: boolean;
  logger?: (level: "info" | "warn" | "error", message: string, meta?: unknown) => void;
}

export class DerivApiError extends Error {
  constructor(
    message: string,
    public readonly payload?: unknown
  ) {
    super(message);
  }
}

export class DerivWebSocketClient {
  private ws: WebSocket | null = null;
  private reqId = 1;
  private pending = new Map<number, { resolve: (message: DerivMessage) => void; reject: (error: Error) => void }>();
  private tickHandlers = new Map<string, (tick: { symbol: string; quote: number; epoch: number }) => void>();
  private reconnectTimer: NodeJS.Timeout | null = null;
  private closing = false;

  constructor(private readonly options: DerivClientOptions) {}

  async connect(): Promise<void> {
    if (this.ws?.readyState === WebSocket.OPEN) return;
    this.closing = false;
    await new Promise<void>((resolve, reject) => {
      const ws = new WebSocket(this.options.url);
      this.ws = ws;
      ws.once("open", () => {
        this.log("info", "Deriv WebSocket connected");
        resolve();
      });
      ws.once("error", reject);
      ws.on("message", (raw) => this.handleMessage(raw.toString()));
      ws.on("close", () => {
        this.rejectAll(new DerivApiError("Deriv WebSocket closed"));
        if (!this.closing && this.options.reconnect !== false) this.scheduleReconnect();
      });
    });
  }

  async authorize(token: string): Promise<DerivMessage> {
    return this.request({ authorize: token });
  }

  async activeSymbols(): Promise<DerivMessage> {
    return this.request({ active_symbols: "brief", product_type: "basic" });
  }

  async subscribeTicks(symbol: string, onTick: (tick: { symbol: string; quote: number; epoch: number }) => void): Promise<string> {
    const response = await this.request({ ticks: symbol, subscribe: 1 });
    const subscriptionId = getSubscriptionId(response);
    if (subscriptionId) this.tickHandlers.set(subscriptionId, onTick);
    return subscriptionId;
  }

  async proposal(params: {
    symbol: string;
    contract_type: "CALL" | "PUT";
    amount: number;
    basis: "stake" | "payout";
    currency: string;
    duration: number;
    duration_unit: string;
  }): Promise<DerivMessage> {
    return this.request({ proposal: 1, ...params });
  }

  async buy(proposalId: string, price: number): Promise<DerivMessage> {
    if (this.options.dryRun || !this.options.allowLiveTrading) {
      this.log("warn", "Dry-run/live-trading guard prevented Deriv buy", { proposalId, price });
      return { buy: { contract_id: `dry-run-${Date.now()}`, buy_price: price }, dry_run: true };
    }
    return this.request({ buy: proposalId, price });
  }

  async proposalOpenContract(contractId: string): Promise<DerivMessage> {
    return this.request({ proposal_open_contract: 1, contract_id: contractId, subscribe: 1 });
  }

  async unsubscribe(subscriptionId: string): Promise<DerivMessage> {
    this.tickHandlers.delete(subscriptionId);
    return this.request({ forget: subscriptionId });
  }

  close(): void {
    this.closing = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.ws?.close();
    this.ws = null;
  }

  private async request(payload: DerivMessage): Promise<DerivMessage> {
    await this.connect();
    const req_id = this.reqId++;
    const message = { ...payload, req_id };
    return new Promise((resolve, reject) => {
      this.pending.set(req_id, { resolve, reject });
      this.ws?.send(JSON.stringify(message), (error) => {
        if (error) {
          this.pending.delete(req_id);
          reject(error);
        }
      });
    });
  }

  private handleMessage(raw: string): void {
    const message = JSON.parse(raw) as DerivMessage;
    if (message.error) {
      const reqId = Number(message.req_id);
      const pending = this.pending.get(reqId);
      const error = new DerivApiError("Deriv API error", message.error);
      if (pending) {
        this.pending.delete(reqId);
        pending.reject(error);
      } else {
        this.log("error", error.message, message.error);
      }
      return;
    }

    const subscriptionId = getSubscriptionId(message);
    if (subscriptionId && message.tick) {
      const tick = message.tick as { symbol?: string; quote?: number; epoch?: number };
      const handler = this.tickHandlers.get(subscriptionId);
      if (handler && tick.symbol && typeof tick.quote === "number" && typeof tick.epoch === "number") {
        handler({ symbol: tick.symbol, quote: tick.quote, epoch: tick.epoch });
      }
    }

    const reqId = Number(message.req_id);
    const pending = this.pending.get(reqId);
    if (pending) {
      this.pending.delete(reqId);
      pending.resolve(message);
    }
  }

  private scheduleReconnect(): void {
    this.log("warn", "Deriv WebSocket disconnected; reconnecting soon");
    this.reconnectTimer = setTimeout(() => {
      void this.connect().catch((error) => this.log("error", "Reconnect failed", error));
    }, 2000);
  }

  private rejectAll(error: Error): void {
    for (const pending of this.pending.values()) pending.reject(error);
    this.pending.clear();
  }

  private log(level: "info" | "warn" | "error", message: string, meta?: unknown): void {
    this.options.logger?.(level, message, meta);
  }
}

function getSubscriptionId(message: DerivMessage): string {
  const subscription = message.subscription as { id?: string } | undefined;
  return subscription?.id ?? "";
}
