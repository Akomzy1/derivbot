"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Badge, Button, Card, Field, Input, Select, Switch } from "../../../components/ui/primitives";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

const steps = ["Basic", "Trade", "Indicators", "Risk", "Review"] as const;

interface FormState {
  name: string;
  demoOnly: boolean;
  symbol: string;
  strategy: string;
  contractType: string;
  stake: string;
  currency: string;
  duration: string;
  durationUnit: string;
  candleSizeTicks: string;
  emaFast: string;
  emaMedium: string;
  emaTrend: string;
  rsiPeriod: string;
  breakoutLookback: string;
  atrPeriod: string;
  maxDailyLoss: string;
  maxTradesPerDay: string;
  maxConsecutiveLosses: string;
  cooldownSeconds: string;
  oneOpenTrade: boolean;
  dryRunLocked: boolean;
}

const defaults: FormState = {
  name: "Synthetic Momentum Breakout v1",
  demoOnly: true,
  symbol: "1HZ100V",
  strategy: "Synthetic Momentum Breakout v1",
  contractType: "Rise/Fall",
  stake: "1",
  currency: "USD",
  duration: "5",
  durationUnit: "t",
  candleSizeTicks: "20",
  emaFast: "9",
  emaMedium: "21",
  emaTrend: "50",
  rsiPeriod: "14",
  breakoutLookback: "5",
  atrPeriod: "14",
  maxDailyLoss: "10",
  maxTradesPerDay: "20",
  maxConsecutiveLosses: "3",
  cooldownSeconds: "90",
  oneOpenTrade: true,
  dryRunLocked: true
};

export function CreateBotWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(defaults);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const errors = useMemo(() => validate(form), [form]);
  const stepErrors = errorsForStep(errors, step);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function next() {
    if (stepErrors.length === 0) setStep((current) => Math.min(current + 1, steps.length - 1));
  }

  async function submit() {
    const currentErrors = validate(form);
    if (currentErrors.length > 0) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const response = await fetch(`${apiUrl}/api/bots`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          symbol: form.symbol,
          demoOnly: true,
          stake: Number(form.stake),
          currency: form.currency,
          duration: Number(form.duration),
          durationUnit: form.durationUnit,
          candleSizeTicks: Number(form.candleSizeTicks),
          emaFast: Number(form.emaFast),
          emaMedium: Number(form.emaMedium),
          emaTrend: Number(form.emaTrend),
          rsiPeriod: Number(form.rsiPeriod),
          atrPeriod: Number(form.atrPeriod),
          breakoutLookback: Number(form.breakoutLookback),
          cooldownSeconds: Number(form.cooldownSeconds),
          maxTradesPerDay: Number(form.maxTradesPerDay),
          maxDailyLoss: Number(form.maxDailyLoss),
          maxConsecutiveLosses: Number(form.maxConsecutiveLosses)
        })
      });
      if (!response.ok) throw new Error("Could not create bot");
      const json = await response.json();
      const created = (json && typeof json === "object" && "data" in json ? json.data : json) as { id?: string };
      router.push(created.id ? `/bots/${created.id}` : "/bots");
      router.refresh();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not create bot");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[280px_1fr]">
      <Card className="h-fit">
        <div className="grid gap-2">
          {steps.map((label, index) => (
            <button
              key={label}
              className={`rounded-md border px-3 py-3 text-left text-sm transition ${index === step ? "border-primary/60 bg-primary/10 text-foreground" : "border-border bg-white/[0.03] text-muted-foreground hover:bg-white/[0.06]"}`}
              onClick={() => setStep(index)}
              type="button"
            >
              <span className="font-semibold">{index + 1}. {label}</span>
            </button>
          ))}
        </div>
      </Card>
      <Card>
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">{steps[step]} Setup</h2>
            <p className="mt-1 text-sm text-muted-foreground">Step {step + 1} of {steps.length}</p>
          </div>
          <Badge variant="danger">Dry-run locked</Badge>
        </div>

        {step === 0 ? <BasicStep form={form} update={update} /> : null}
        {step === 1 ? <TradeStep form={form} update={update} /> : null}
        {step === 2 ? <IndicatorStep form={form} update={update} /> : null}
        {step === 3 ? <RiskStep form={form} update={update} /> : null}
        {step === 4 ? <ReviewStep form={form} /> : null}

        {stepErrors.length > 0 ? (
          <div className="mt-5 rounded-lg border border-red-400/25 bg-red-400/10 p-4">
            <p className="text-sm font-semibold text-red-100">Please fix these before continuing:</p>
            <ul className="mt-2 grid gap-1 text-sm text-red-100">
              {stepErrors.map((error) => <li key={error.message}>{error.message}</li>)}
            </ul>
          </div>
        ) : null}
        {submitError ? <div className="mt-5"><Alert variant="danger">{submitError}</Alert></div> : null}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <Button variant="secondary" type="button" onClick={() => setStep((current) => Math.max(current - 1, 0))} disabled={step === 0 || submitting}>Back</Button>
          {step < steps.length - 1 ? (
            <Button type="button" onClick={next} disabled={stepErrors.length > 0}>Continue</Button>
          ) : (
            <Button type="button" onClick={() => void submit()} disabled={errors.length > 0 || submitting}>{submitting ? "Creating" : "Create Bot"}</Button>
          )}
        </div>
      </Card>
    </div>
  );
}

function BasicStep({ form, update }: StepProps) {
  return (
    <div className="grid gap-5">
      <Field label="Bot name"><Input value={form.name} onChange={(event) => update("name", event.target.value)} /></Field>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Symbol">
          <Select value={form.symbol} onChange={(event) => update("symbol", event.target.value)}>
            <option value="1HZ100V">1HZ100V - Volatility 100 (1s)</option>
            <option value="1HZ75V">1HZ75V - Volatility 75 (1s)</option>
            <option value="R_100">R_100 - Volatility 100</option>
          </Select>
        </Field>
        <Field label="Strategy">
          <Select value={form.strategy} onChange={(event) => update("strategy", event.target.value)}>
            <option>Synthetic Momentum Breakout v1</option>
          </Select>
        </Field>
      </div>
      <div className="rounded-lg border border-border bg-white/[0.035] p-4">
        <div className="flex flex-wrap gap-2"><Badge variant="warning">Demo only</Badge><Badge variant="danger">Dry-run default</Badge></div>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Account mode is demo-only by default. Live trading is not available from this form.
        </p>
      </div>
    </div>
  );
}

function TradeStep({ form, update }: StepProps) {
  return (
    <div className="grid gap-5">
      <Alert variant="info">Rise/Fall contract setup creates CALL/PUT style strategy execution after risk checks.</Alert>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Contract type"><Select value={form.contractType} onChange={(event) => update("contractType", event.target.value)}><option>Rise/Fall</option></Select></Field>
        <Field label="Stake"><Input type="number" min="0" step="0.01" value={form.stake} onChange={(event) => update("stake", event.target.value)} /></Field>
        <Field label="Currency"><Select value={form.currency} onChange={(event) => update("currency", event.target.value)}><option>USD</option></Select></Field>
        <Field label="Duration"><Input type="number" min="1" value={form.duration} onChange={(event) => update("duration", event.target.value)} /></Field>
        <Field label="Duration unit"><Select value={form.durationUnit} onChange={(event) => update("durationUnit", event.target.value)}><option value="t">Ticks</option><option value="m">Minutes</option></Select></Field>
      </div>
    </div>
  );
}

function IndicatorStep({ form, update }: StepProps) {
  return (
    <div className="grid gap-5">
      <StrategyExplanation />
      <div className="grid gap-4 md:grid-cols-2">
        <AdvancedNumber label="Candle size in ticks" helper="How many ticks form one strategy candle." value={form.candleSizeTicks} onChange={(value) => update("candleSizeTicks", value)} />
        <AdvancedNumber label="EMA fast" helper="Short-term trend response." value={form.emaFast} onChange={(value) => update("emaFast", value)} />
        <AdvancedNumber label="EMA medium" helper="Middle trend confirmation." value={form.emaMedium} onChange={(value) => update("emaMedium", value)} />
        <AdvancedNumber label="EMA trend" helper="Longer trend filter." value={form.emaTrend} onChange={(value) => update("emaTrend", value)} />
        <AdvancedNumber label="RSI period" helper="Momentum confirmation window." value={form.rsiPeriod} onChange={(value) => update("rsiPeriod", value)} />
        <AdvancedNumber label="Breakout lookback" helper="Recent high/low confirmation window." value={form.breakoutLookback} onChange={(value) => update("breakoutLookback", value)} />
        <AdvancedNumber label="ATR volatility filter" helper="Volatility context for no-trade decisions." value={form.atrPeriod} onChange={(value) => update("atrPeriod", value)} />
      </div>
    </div>
  );
}

function RiskStep({ form, update }: StepProps) {
  return (
    <div className="grid gap-5">
      <Alert>Risk filters can block signals before proposal creation. They do not remove trading risk.</Alert>
      <div className="grid gap-4 md:grid-cols-2">
        <AdvancedNumber label="Max daily loss" helper="Stops new entries after this loss threshold." value={form.maxDailyLoss} onChange={(value) => update("maxDailyLoss", value)} />
        <AdvancedNumber label="Max trades per day" helper="Caps daily activity." value={form.maxTradesPerDay} onChange={(value) => update("maxTradesPerDay", value)} />
        <AdvancedNumber label="Max consecutive losses" helper="Stops after a loss streak." value={form.maxConsecutiveLosses} onChange={(value) => update("maxConsecutiveLosses", value)} />
        <AdvancedNumber label="Cooldown seconds" helper="Wait time after trade or loss." value={form.cooldownSeconds} onChange={(value) => update("cooldownSeconds", value)} />
      </div>
      <div className="grid gap-3 rounded-lg border border-border bg-white/[0.035] p-4">
        <Switch name="oneOpenTrade" checked={form.oneOpenTrade} onCheckedChange={(checked) => update("oneOpenTrade", checked)} label="One open trade at a time" />
        <p className="text-sm text-muted-foreground">One open trade at a time is enforced by the risk engine.</p>
        <div className="flex flex-wrap gap-2"><Badge variant="danger">Dry-run mode locked on</Badge><Badge variant="warning">Live trading unavailable here</Badge></div>
      </div>
    </div>
  );
}

function ReviewStep({ form }: { form: FormState }) {
  const summary = [
    ["Bot", form.name],
    ["Mode", "Demo / Dry Run"],
    ["Symbol", form.symbol],
    ["Strategy", form.strategy],
    ["Stake", `${form.stake} ${form.currency}`],
    ["Duration", `${form.duration}${form.durationUnit}`],
    ["EMA stack", `${form.emaFast} / ${form.emaMedium} / ${form.emaTrend}`],
    ["Risk", `Loss cap ${form.maxDailyLoss}, ${form.maxTradesPerDay} trades/day, ${form.cooldownSeconds}s cooldown`]
  ];
  return (
    <div className="grid gap-5">
      <Alert variant="danger">
        Review carefully. The bot will be created disabled by the API, configured for demo/dry-run operation, and should be tested before any future live setup.
      </Alert>
      <div className="grid gap-3">
        {summary.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-1 rounded-md border border-border bg-white/[0.035] p-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm text-muted-foreground">{label}</span>
            <span className="text-sm font-semibold text-slate-100">{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function StrategyExplanation() {
  return (
    <div className="rounded-lg border border-border bg-white/[0.035] p-4">
      <h3 className="font-semibold">Synthetic Momentum Breakout v1</h3>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        This rules-based strategy checks trend alignment, momentum confirmation, breakout confirmation, and risk filters before any proposal request. It does not guarantee profit.
      </p>
    </div>
  );
}

function AdvancedNumber({ label, helper, value, onChange }: { label: string; helper: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="grid gap-2">
      <Field label={label}><Input type="number" value={value} onChange={(event) => onChange(event.target.value)} /></Field>
      <p className="text-xs leading-5 text-muted-foreground">{helper}</p>
    </div>
  );
}

interface ValidationError {
  field: keyof FormState;
  message: string;
}

function validate(form: FormState): ValidationError[] {
  const errors: ValidationError[] = [];
  const stake = Number(form.stake);
  const maxDailyLoss = Number(form.maxDailyLoss);
  const duration = Number(form.duration);
  const emaFast = Number(form.emaFast);
  const emaMedium = Number(form.emaMedium);
  const emaTrend = Number(form.emaTrend);
  const maxTradesPerDay = Number(form.maxTradesPerDay);
  const cooldownSeconds = Number(form.cooldownSeconds);

  if (!form.name.trim()) errors.push({ field: "name", message: "Bot name is required." });
  if (stake <= 0 || Number.isNaN(stake)) errors.push({ field: "stake", message: "Stake must be greater than 0." });
  if (maxDailyLoss <= 0 || Number.isNaN(maxDailyLoss)) errors.push({ field: "maxDailyLoss", message: "Max daily loss must be greater than 0." });
  if (duration <= 0 || Number.isNaN(duration)) errors.push({ field: "duration", message: "Duration must be valid." });
  if (!(emaFast < emaMedium && emaMedium < emaTrend)) errors.push({ field: "emaFast", message: "EMA values must satisfy fast < medium < trend." });
  if (maxTradesPerDay < 1 || maxTradesPerDay > 200 || Number.isNaN(maxTradesPerDay)) errors.push({ field: "maxTradesPerDay", message: "Max trades per day must be between 1 and 200." });
  if (cooldownSeconds < 0 || Number.isNaN(cooldownSeconds)) errors.push({ field: "cooldownSeconds", message: "Cooldown must be non-negative." });

  return errors;
}

function errorsForStep(errors: ValidationError[], step: number) {
  const fieldsByStep: Array<Array<keyof FormState>> = [
    ["name", "symbol", "strategy"],
    ["stake", "duration", "durationUnit"],
    ["candleSizeTicks", "emaFast", "emaMedium", "emaTrend", "rsiPeriod", "breakoutLookback", "atrPeriod"],
    ["maxDailyLoss", "maxTradesPerDay", "maxConsecutiveLosses", "cooldownSeconds"],
    errors.map((error) => error.field)
  ];
  const fields = fieldsByStep[step] ?? [];
  return errors.filter((error) => fields.includes(error.field));
}

interface StepProps {
  form: FormState;
  update: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
}
