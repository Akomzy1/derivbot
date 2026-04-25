import { Alert, Badge, Card, PageHeader, StatCard } from "../../../components/ui/primitives";
import { DerivConnectionForm } from "./settings-client";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const derivEndpoint = process.env.DERIV_WS_AUTH_URL ?? process.env.DERIV_WS_PUBLIC_URL ?? "wss://ws.derivws.com/websockets/v3";
const derivAppId = process.env.DERIV_APP_ID ?? "1089";

export default function DerivSettingsPage() {
  return (
    <div className="grid gap-6">
      <Alert>
        Deriv connection settings are demo-first in this MVP. Saving a token does not enable live trading from the frontend.
      </Alert>
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <PageHeader
          eyebrow="Settings"
          title="Deriv Connection"
          description="Configure Deriv access for local dry-run automation while keeping token handling and live trading controls explicit."
        />
        <div className="flex flex-wrap gap-2">
          <Badge variant="warning">Demo recommended</Badge>
          <Badge variant="danger">Live locked</Badge>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Connection" value="Not verified" detail="Test endpoint pending" tone="warning" />
        <StatCard label="Account Type" value="Demo preferred" detail="Real mode locked by default" tone="warning" />
        <StatCard label="WebSocket" value="Configured" detail="Endpoint visible below" tone="info" />
        <StatCard label="Token" value="Masked" detail="Full token never displayed" tone="success" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <div className="mb-5">
            <h2 className="text-lg font-semibold">Connection Status</h2>
            <p className="mt-1 text-sm text-muted-foreground">Safe summary without exposing secrets.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <StatusRow label="Connected" value="Not checked" tone="warning" />
            <StatusRow label="Account type" value="Demo / unknown" tone="info" />
            <StatusRow label="Last checked" value="Not yet tested" tone="default" />
            <StatusRow label="WebSocket status" value="Placeholder" tone="default" />
            <StatusRow label="Token status" value="Stored token masked" tone="success" />
            <StatusRow label="Live trading" value="Disabled by default" tone="danger" />
          </div>
        </Card>

        <Card>
          <div className="mb-5">
            <h2 className="text-lg font-semibold">Connect Deriv</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Deriv App ID identifies this local app connection. Store a demo token for local MVP testing.
            </p>
          </div>
          <DerivConnectionForm />
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card>
          <Badge variant="warning">Account Mode</Badge>
          <h2 className="mt-5 text-lg font-semibold">Demo mode recommended</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Use demo mode while validating strategy behavior, logs, and risk limits. Live mode is locked by default and requires explicit backend configuration.
          </p>
        </Card>
        <Card>
          <Badge variant="danger">Safety</Badge>
          <h2 className="mt-5 text-lg font-semibold">Dry-run first</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Dry-run mode records what the system would do without placing live orders. Automated trading is risky, and this app makes no profit claims.
          </p>
        </Card>
        <Card>
          <Badge variant="info">Developer</Badge>
          <h2 className="mt-5 text-lg font-semibold">Debug details</h2>
          <div className="mt-4 grid gap-3">
            <StatusRow label="Environment" value="Local MVP" tone="info" />
            <StatusRow label="API base URL" value={apiUrl} tone="default" />
            <StatusRow label="Worker status" value="Placeholder" tone="warning" />
            <StatusRow label="Deriv App ID" value={derivAppId} tone="info" />
            <StatusRow label="Deriv endpoint" value={maskEndpoint(derivEndpoint)} tone="default" />
          </div>
        </Card>
      </div>

      <Alert variant="danger">
        Production systems should encrypt Deriv tokens at rest, rotate keys, audit access, verify account type, and keep live-trading authorization on the backend.
      </Alert>
    </div>
  );
}

function StatusRow({ label, value, tone }: { label: string; value: string; tone: "success" | "warning" | "danger" | "info" | "default" }) {
  return (
    <div className="rounded-md border border-border bg-white/[0.035] p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="break-all text-sm font-semibold text-slate-100">{value}</span>
        <Badge variant={tone}>{tone}</Badge>
      </div>
    </div>
  );
}

function maskEndpoint(endpoint: string) {
  return endpoint.replace(/token=[^&]+/i, "token=***");
}
