"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Field, Input, Select, Switch } from "../components/ui/primitives";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export function BotForm({ bot }: { bot?: BotDetail }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  async function onSubmit(formData: FormData) {
    setSaving(true);
    const body = Object.fromEntries(formData.entries());
    const response = await fetch(`${apiUrl}/api/bots${bot ? `/${bot.id}` : ""}`, {
      method: bot ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    setSaving(false);
    if (response.ok) router.refresh();
  }

  return (
    <form action={onSubmit}>
      <Field label="Name">
        <Input name="name" defaultValue={bot?.name ?? "Synthetic Momentum Breakout v1"} />
      </Field>
      <Field label="Symbol">
        <Input name="symbol" defaultValue={bot?.symbol ?? "1HZ100V"} />
      </Field>
      <Switch name="demoOnly" defaultChecked={bot?.demoOnly ?? true} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Stake">
          <Input name="stake" type="number" step="0.01" defaultValue={String(bot?.stake ?? 1)} />
        </Field>
        <Field label="Currency">
          <Select name="currency" defaultValue={bot?.currency ?? "USD"}>
            <option value="USD">USD</option>
          </Select>
        </Field>
        <Field label="Duration">
          <Input name="duration" type="number" defaultValue={bot?.duration ?? 5} />
        </Field>
        <Field label="Duration Unit">
          <Input name="durationUnit" defaultValue={bot?.durationUnit ?? "t"} />
        </Field>
      </div>
      <h3 className="pt-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">Strategy Settings</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Candle Ticks">
          <Input name="candleSizeTicks" type="number" defaultValue={bot?.strategyConfig?.candleSizeTicks ?? 20} />
        </Field>
        <Field label="EMA Fast">
          <Input name="emaFast" type="number" defaultValue={bot?.strategyConfig?.emaFast ?? 9} />
        </Field>
        <Field label="EMA Medium">
          <Input name="emaMedium" type="number" defaultValue={bot?.strategyConfig?.emaMedium ?? 21} />
        </Field>
        <Field label="EMA Trend">
          <Input name="emaTrend" type="number" defaultValue={bot?.strategyConfig?.emaTrend ?? 50} />
        </Field>
        <Field label="RSI Period">
          <Input name="rsiPeriod" type="number" defaultValue={bot?.strategyConfig?.rsiPeriod ?? 14} />
        </Field>
        <Field label="Breakout Lookback">
          <Input name="breakoutLookback" type="number" defaultValue={bot?.strategyConfig?.breakoutLookback ?? 5} />
        </Field>
      </div>
      <h3 className="pt-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">Risk Settings</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Cooldown Seconds">
          <Input name="cooldownSeconds" type="number" defaultValue={bot?.strategyConfig?.cooldownSeconds ?? 90} />
        </Field>
        <Field label="Max Trades/Day">
          <Input name="maxTradesPerDay" type="number" defaultValue={bot?.strategyConfig?.maxTradesPerDay ?? 20} />
        </Field>
        <Field label="Max Daily Loss">
          <Input name="maxDailyLoss" type="number" step="0.01" defaultValue={String(bot?.strategyConfig?.maxDailyLoss ?? 10)} />
        </Field>
        <Field label="Max Loss Streak">
          <Input name="maxConsecutiveLosses" type="number" defaultValue={bot?.strategyConfig?.maxConsecutiveLosses ?? 3} />
        </Field>
      </div>
      <Button disabled={saving}>{saving ? "Saving" : bot ? "Save Bot" : "Create Bot"}</Button>
    </form>
  );
}

export function BotActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  async function post(action: "start" | "stop") {
    if (action === "start") {
      const confirmed = window.confirm(
        "Start this bot? The local MVP is dry-run by default and live trading remains disabled unless explicitly configured outside this UI."
      );
      if (!confirmed) return;
    }
    await fetch(`${apiUrl}/api/bots/${id}/${action}`, { method: "POST" });
    router.refresh();
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button onClick={() => void post("start")} disabled={status === "RUNNING"}>Start</Button>
      <Button variant="danger" onClick={() => void post("stop")} disabled={status !== "RUNNING"}>Stop</Button>
    </div>
  );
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
}
