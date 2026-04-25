import { Badge, Card } from "../ui/primitives";

export interface RiskStatusData {
  dailyLossUsed: number;
  maxDailyLoss: number;
  tradesUsedToday: number;
  maxTradesPerDay: number;
  consecutiveLosses: number;
  maxConsecutiveLosses: number;
  cooldownActive: boolean;
}

export function RiskStatusPanel({ data }: { data: RiskStatusData }) {
  return (
    <Card>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Risk Status</h2>
          <p className="mt-1 text-sm text-muted-foreground">Usage against configured dry-run risk limits.</p>
        </div>
        <Badge variant={data.cooldownActive ? "warning" : "success"}>{data.cooldownActive ? "Cooldown" : "Clear"}</Badge>
      </div>
      <div className="grid gap-4">
        <RiskBar label="Daily loss usage" value={data.dailyLossUsed} max={data.maxDailyLoss} suffix="USD" />
        <RiskBar label="Trades used today" value={data.tradesUsedToday} max={data.maxTradesPerDay} />
        <RiskBar label="Consecutive losses" value={data.consecutiveLosses} max={data.maxConsecutiveLosses} />
        <div className="rounded-md border border-border bg-white/[0.035] p-3">
          <p className="text-xs text-muted-foreground">Cooldown status</p>
          <p className="mt-1 text-sm font-semibold text-slate-100">{data.cooldownActive ? "Active" : "Inactive"}</p>
        </div>
      </div>
    </Card>
  );
}

function RiskBar({ label, value, max, suffix = "" }: { label: string; value: number; max: number; suffix?: string }) {
  const percent = Math.min((value / Math.max(max, 1)) * 100, 100);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold text-slate-100">{value}{suffix ? ` ${suffix}` : ""} / {max}{suffix ? ` ${suffix}` : ""}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/[0.08]">
        <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-emerald-300" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
