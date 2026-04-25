import { Badge, Card } from "../ui/primitives";

export function PerformanceChart({ values, title = "Performance", usingSample = false }: { values: number[]; title?: string; usingSample?: boolean }) {
  const min = Math.min(...values);
  const max = Math.max(...values);

  return (
    <Card>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">Equity curve preview. No profitability claims.</p>
        </div>
        <Badge variant={usingSample ? "warning" : "info"}>{usingSample ? "Sample" : "API"}</Badge>
      </div>
      <div className="flex h-56 items-end gap-2 rounded-lg border border-border bg-slate-950/55 p-4">
        {values.map((value, index) => {
          const height = ((value - min) / Math.max(max - min, 0.01)) * 78 + 18;
          return (
            <div key={index} className="flex h-full flex-1 items-end">
              <div
                className="w-full rounded-t bg-gradient-to-t from-cyan-500/30 via-cyan-300/65 to-emerald-200 transition hover:opacity-80"
                style={{ height: `${height}%` }}
                title={`${value.toFixed(2)} USD`}
              />
            </div>
          );
        })}
      </div>
    </Card>
  );
}
