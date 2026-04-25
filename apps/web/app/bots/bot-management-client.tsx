"use client";

import { useMemo, useState } from "react";
import { Badge, EmptyState, Field, Input, LinkButton, Select } from "../../components/ui/primitives";
import type { BotSummary } from "../../lib/bot-management-data";
import { BotActions } from "../ui";

export function BotFilters({ bots }: { bots: BotSummary[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [mode, setMode] = useState("All");

  const filtered = useMemo(() => {
    return bots.filter((bot) => {
      const matchesSearch = `${bot.name} ${bot.symbol}`.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = status === "All" || statusForFilter(bot.status) === status;
      const matchesMode = mode === "All" || bot.mode === mode || (mode === "Demo" && bot.demoOnly);
      return matchesSearch && matchesStatus && matchesMode;
    });
  }, [bots, mode, search, status]);

  return (
    <div className="grid gap-5">
      <div className="grid gap-3 rounded-lg border border-border bg-card/72 p-4 sm:grid-cols-[1fr_180px_180px]">
        <Field label="Search">
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Bot name or symbol" />
        </Field>
        <Field label="Status">
          <Select value={status} onChange={(event) => setStatus(event.target.value)}>
            {["All", "Active", "Paused", "Stopped", "Error"].map((item) => <option key={item}>{item}</option>)}
          </Select>
        </Field>
        <Field label="Mode">
          <Select value={mode} onChange={(event) => setMode(event.target.value)}>
            {["All", "Demo", "Live", "Dry Run"].map((item) => <option key={item}>{item}</option>)}
          </Select>
        </Field>
      </div>
      {filtered.length > 0 ? (
        <div className="grid gap-3">
          {filtered.map((bot) => <BotListCard bot={bot} key={bot.id} />)}
        </div>
      ) : (
        <EmptyState title="No bots match these filters" description="Try a different search or create your first dry-run bot configuration." />
      )}
    </div>
  );
}

function BotListCard({ bot }: { bot: BotSummary }) {
  const isSample = bot.id.startsWith("sample-");
  return (
    <article className="rounded-lg border border-border bg-card/88 p-4 shadow-glow backdrop-blur">
      <div className="grid gap-4 xl:grid-cols-[1fr_auto] xl:items-center">
        <a href={isSample ? "/bots/new" : `/bots/${bot.id}`} className="grid gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{bot.name}</h2>
            <Badge variant={statusTone(bot.status)}>{statusLabel(bot.status)}</Badge>
            <Badge variant="danger">{bot.mode}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">{bot.strategyName} / {bot.symbol}</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Today P/L" value={`${bot.todayProfit >= 0 ? "+" : ""}${bot.todayProfit.toFixed(2)} ${bot.currency}`} tone={bot.todayProfit >= 0 ? "text-emerald-200" : "text-red-200"} />
            <Metric label="Trades Today" value={String(bot.tradesToday)} />
            <Metric label="Risk Status" value={bot.riskStatus} />
            <Metric label="Mode" value={bot.demoOnly ? "Demo / Dry Run" : "Demo"} />
          </div>
        </a>
        <div className="flex flex-wrap gap-2">
          {isSample ? <LinkButton href="/bots/new" variant="secondary">Create Bot</LinkButton> : <BotActions id={bot.id} status={bot.status} />}
        </div>
      </div>
    </article>
  );
}

function Metric({ label, value, tone = "text-slate-100" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-md border border-border bg-white/[0.035] p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`mt-1 text-sm font-semibold ${tone}`}>{value}</p>
    </div>
  );
}

function statusForFilter(status: string) {
  if (status === "RUNNING") return "Active";
  if (status === "PAUSED") return "Paused";
  if (status === "ERROR") return "Error";
  return "Stopped";
}

function statusLabel(status: string) {
  return statusForFilter(status);
}

function statusTone(status: string): "success" | "warning" | "danger" | "default" {
  if (status === "RUNNING") return "success";
  if (status === "ERROR") return "danger";
  if (status === "PAUSED") return "warning";
  return "default";
}
