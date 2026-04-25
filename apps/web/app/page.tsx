import { Alert, Badge, Card, LinkButton, PageHeader, StatCard } from "../components/ui/primitives";

const workflow = [
  ["Connect Deriv", "Store a demo token placeholder and prepare market access for synthetic instruments."],
  ["Configure strategy", "Choose symbol, stake, candle size, indicators, and risk thresholds."],
  ["Run in demo mode", "Keep execution dry-run by default while proposals and signals are recorded."],
  ["Monitor risk", "Review trade history, bot logs, limits, and stop controls from the dashboard."]
];

const riskControls = ["Max daily loss", "Max trades per day", "Max consecutive losses", "Cooldown", "Manual stop button", "Dry-run mode"];

const plans = [
  ["Starter", "Editable", "Local demo bots, dry-run monitoring, basic strategy configuration."],
  ["Pro", "Editable", "More bot profiles, richer reporting, team-ready controls."],
  ["Provider / Agency", "Editable", "Multi-account operations, audit workflows, and provider tooling."]
];

export default function LandingPage() {
  return (
    <div className="grid gap-20 pb-10">
      <section className="grid min-h-[calc(100vh-9rem)] content-center gap-10 py-10 lg:grid-cols-[1.02fr_0.98fr] lg:items-center">
        <div className="grid gap-7">
          <Badge variant="warning" className="w-fit">Demo-first / Dry-run by default</Badge>
          <PageHeader
            eyebrow="Deriv Automation Platform"
            title="Automated Deriv strategy execution, with safety controls"
            description="Connect Deriv, choose a strategy, run in demo mode, and monitor performance with clear risk limits before considering live deployment."
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            <LinkButton href="/dashboard" className="w-full sm:w-auto">Open Dashboard</LinkButton>
            <LinkButton href="#strategy" variant="secondary" className="w-full sm:w-auto">View Strategy</LinkButton>
          </div>
          <Alert variant="info">Sample metrics shown on this page are demo data for product preview only.</Alert>
        </div>
        <DashboardPreview />
      </section>

      <section id="preview" className="grid gap-6">
        <PageHeader
          eyebrow="Product Preview"
          title="A control room for demo-first automation"
          description="Beautiful operational cards make bot state, market context, strategy settings, and risk limits easy to scan."
        />
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label="Bot Status" value="Running" detail="Sample demo bot" tone="success" />
          <StatCard label="Market" value="1HZ100V" detail="Synthetic index sample" tone="info" />
          <StatCard label="Risk Mode" value="Dry Run" detail="Live orders disabled" tone="danger" />
        </div>
        <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <Card>
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Recent Trades</h2>
                <p className="mt-1 text-sm text-muted-foreground">Demo sample activity, not performance claims.</p>
              </div>
              <Badge variant="warning">Sample</Badge>
            </div>
            <div className="overflow-x-auto">
              <table>
                <thead>
                  <tr><th>Time</th><th>Side</th><th>Status</th><th>Stake</th></tr>
                </thead>
                <tbody>
                  <tr><td>09:30</td><td><Badge variant="success">CALL</Badge></td><td>DRY_RUN</td><td>1.00 USD</td></tr>
                  <tr><td>09:42</td><td><Badge variant="danger">PUT</Badge></td><td>BLOCKED</td><td>Cooldown</td></tr>
                  <tr><td>10:05</td><td><Badge variant="success">CALL</Badge></td><td>DRY_RUN</td><td>1.00 USD</td></tr>
                </tbody>
              </table>
            </div>
          </Card>
          <Card>
            <h2 className="text-lg font-semibold">Risk Limits</h2>
            <div className="mt-5 grid gap-3">
              {riskControls.slice(0, 4).map((control) => (
                <div key={control} className="flex items-center justify-between rounded-md border border-border bg-white/[0.035] px-3 py-2">
                  <span className="text-sm text-slate-200">{control}</span>
                  <Badge variant="info">Enabled</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>

      <section className="grid gap-6">
        <PageHeader eyebrow="Workflow" title="How it works" description="The platform separates signal generation from execution controls so risk checks remain central." />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {workflow.map(([title, description], index) => (
            <Card key={title}>
              <Badge variant="info">0{index + 1}</Badge>
              <h3 className="mt-5 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="strategy" className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
        <PageHeader
          eyebrow="Strategy"
          title="Synthetic Momentum Breakout v1"
          description="A rules-based strategy that combines trend, momentum, breakout, and risk filters. It returns CALL, PUT, or no-trade decisions; it does not guarantee wins."
        />
        <Card>
          <div className="grid gap-3">
            {["EMA 9 / EMA 21 / EMA 50 trend alignment", "RSI 14 momentum filter", "ATR 14 volatility context", "Recent high/low breakout confirmation", "Risk engine approval before proposal and buy flow"].map((item) => (
              <div key={item} className="rounded-md border border-border bg-white/[0.035] p-3 text-sm text-slate-200">{item}</div>
            ))}
          </div>
        </Card>
      </section>

      <section className="grid gap-6">
        <PageHeader eyebrow="Risk Controls" title="Designed around restraint" description="Execution safeguards are visible, configurable, and dry-run first." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {riskControls.map((control) => (
            <Card key={control} className="p-4">
              <Badge variant={control === "Dry-run mode" ? "danger" : "warning"}>{control}</Badge>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">Configured as part of the bot runner decision flow before any order can be considered.</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid gap-6">
        <PageHeader eyebrow="Pricing" title="Plans placeholder" description="Editable packaging for the SaaS business model. Pricing below is sample copy only." />
        <div className="grid gap-4 lg:grid-cols-3">
          {plans.map(([name, price, description]) => (
            <Card key={name}>
              <Badge variant="info">Placeholder</Badge>
              <h3 className="mt-5 text-xl font-semibold">{name}</h3>
              <p className="mt-3 text-3xl font-bold">{price}</p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{description}</p>
              <LinkButton href="/dashboard" variant="secondary" className="mt-6 w-full">Open Dashboard</LinkButton>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <Alert variant="danger">
          Automated trading is risky. Past performance does not guarantee future results. Demo testing is recommended before any live configuration, and live trading remains disabled by default in this MVP.
        </Alert>
      </section>
    </div>
  );
}

function DashboardPreview() {
  return (
    <Card className="relative overflow-hidden p-0">
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-cyan-300/12 to-transparent" />
      <div className="relative grid gap-4 p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Automation profile</p>
            <h2 className="mt-1 text-xl font-semibold">Momentum Breakout Bot</h2>
          </div>
          <Badge variant="success">Running</Badge>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <MiniMetric label="Market" value="1HZ100V" />
          <MiniMetric label="Stake" value="1 USD" />
          <MiniMetric label="Mode" value="Dry Run" />
        </div>
        <div className="rounded-lg border border-border bg-slate-950/55 p-4">
          <div className="flex items-end gap-2">
            {[42, 58, 52, 66, 64, 78, 70, 88, 82, 96, 90, 104].map((height, index) => (
              <div key={index} className="w-full rounded-t bg-gradient-to-t from-cyan-400/35 to-emerald-300/75" style={{ height }} />
            ))}
          </div>
        </div>
        <div className="grid gap-2">
          <PreviewRow label="Strategy" value="Synthetic Momentum Breakout v1" />
          <PreviewRow label="Daily loss cap" value="10 USD" />
          <PreviewRow label="Cooldown" value="90 seconds" />
        </div>
      </div>
    </Card>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-white/[0.04] p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-semibold">{value}</p>
    </div>
  );
}

function PreviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-border bg-white/[0.035] px-3 py-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-slate-100">{value}</span>
    </div>
  );
}
