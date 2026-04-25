import { Alert, Badge, Card, LinkButton, PageHeader } from "../../components/ui/primitives";
import { sampleBotSummaries, toBotSummary } from "../../lib/bot-management-data";
import type { DashboardBot, DashboardLog, DashboardTrade } from "../../lib/dashboard-data";
import { BotFilters } from "./bot-management-client";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default async function BotsPage() {
  const bots = await getJson<DashboardBot[]>("/api/bots", []);
  const summaries = bots.length > 0 ? await getSummaries(bots) : sampleBotSummaries();

  return (
    <div className="grid gap-6">
      <Alert>
        Bot start/stop actions are wired to the local API. Dry-run mode remains the default and live trading is not enabled by this page.
      </Alert>
      <PageHeader
        eyebrow="Management"
        title="Bots"
        description="Search, inspect, and control demo-first strategy bots with clear risk and mode indicators."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="danger">Dry Run</Badge>
            <LinkButton href="/bots/new">Create Bot</LinkButton>
          </div>
        }
      />
      <Card>
        <BotFilters bots={summaries} />
      </Card>
    </div>
  );
}

async function getSummaries(bots: DashboardBot[]) {
  const summaries = await Promise.all(
    bots.map(async (bot) => {
      const [trades, logs] = await Promise.all([
        getJson<Array<Omit<DashboardTrade, "result"> & { reason?: string | null }>>(`/api/bots/${bot.id}/trades`, []),
        getJson<DashboardLog[]>(`/api/bots/${bot.id}/logs`, [])
      ]);
      return toBotSummary(
        bot,
        trades.map((trade) => ({ ...trade, result: trade.reason ?? trade.status })),
        logs
      );
    })
  );
  return summaries;
}

async function getJson<T>(path: string, fallback: T): Promise<T> {
  try {
    const response = await fetch(`${apiUrl}${path}`, { cache: "no-store" });
    if (!response.ok) return fallback;
    const json = await response.json();
    return (json && typeof json === "object" && "data" in json ? json.data : json) as T;
  } catch {
    return fallback;
  }
}
