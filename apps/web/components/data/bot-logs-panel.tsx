import { Badge, EmptyState } from "../ui/primitives";

export interface BotLogRow {
  id: string;
  timestamp: string;
  severity: string;
  message: string;
  botName: string;
}

export function BotLogsPanel({ logs, usingSample = false }: { logs: BotLogRow[]; usingSample?: boolean }) {
  if (logs.length === 0) return <EmptyState title="No logs yet" description="Bot and worker events will appear here." />;

  return (
    <div className="grid gap-3">
      {usingSample ? <p className="text-xs text-muted-foreground">Showing sample activity until API logs are available.</p> : null}
      {logs.map((log) => (
        <div key={log.id} className={`rounded-lg border p-3 ${rowTone(log.severity)}`}>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={badgeTone(log.severity)}>{log.severity}</Badge>
            <span className="text-xs text-muted-foreground">{new Date(log.timestamp).toLocaleString()}</span>
            <span className="text-xs text-slate-400">{log.botName}</span>
          </div>
          <p className="mt-2 text-sm text-slate-100">{log.message}</p>
        </div>
      ))}
    </div>
  );
}

function badgeTone(severity: string): "success" | "warning" | "danger" | "info" {
  if (severity === "error") return "danger";
  if (severity === "warn") return "warning";
  if (severity === "success") return "success";
  return "info";
}

function rowTone(severity: string) {
  if (severity === "error") return "border-red-400/25 bg-red-400/8";
  if (severity === "warn") return "border-amber-300/25 bg-amber-300/8";
  if (severity === "success") return "border-emerald-300/25 bg-emerald-300/8";
  return "border-border bg-white/[0.035]";
}
