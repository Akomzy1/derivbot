# Derivbot Local MVP

Dry-run first TypeScript monorepo for a Deriv-connected SaaS trading automation MVP.

## Safety Defaults

Real-money trading is disabled by default:

- `BOT_DRY_RUN=true`
- `ALLOW_LIVE_TRADING=false`
- Demo bots are `demoOnly=true`

The strategy never buys directly. The worker follows this flow:

`tick stream -> candle builder -> strategy signal -> risk engine -> Deriv proposal -> proposal validation -> buy only if allowed -> monitor contract -> save result`

Automated trading is risky and does not guarantee profit. Treat this as a local MVP and not a production trading system.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your local env file:

   ```bash
   cp .env.example .env
   ```

3. Start Postgres and Redis:

   ```bash
   docker compose up -d
   ```

4. Generate Prisma client, migrate, and seed:

   ```bash
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```

5. Start the API and dashboard:

   ```bash
   npm run dev
   ```

   Web: `http://localhost:3000`  
   API: `http://localhost:4000`

6. Start the worker in another terminal:

   ```bash
   npm run worker
   ```

## Scripts

- `npm run dev` starts Next.js and Express.
- `npm run worker` starts the bot worker.
- `npm run typecheck` checks TypeScript project references.
- `npm run lint` runs ESLint.
- `npm run test` runs Vitest.
- `npm run db:generate` generates Prisma client.
- `npm run db:migrate` applies local migrations.
- `npm run db:seed` creates a demo user, demo Deriv account placeholder, and demo bot.

## Environment

Required variables are listed in `.env.example`:

- `DATABASE_URL`
- `REDIS_URL`
- `DERIV_APP_ID`
- `DERIV_WS_PUBLIC_URL`
- `DERIV_WS_AUTH_URL`
- `BOT_DRY_RUN`
- `ALLOW_LIVE_TRADING`
- `JWT_SECRET`
- `API_PORT`
- `NEXT_PUBLIC_API_URL`

The API and worker validate environment variables on startup.

## Deriv Token Setup

Use `POST /api/deriv/connect-token` with `{ "token": "..." }` to store a demo token placeholder for the demo user. The current implementation base64-encodes the token only so the local MVP can exercise the flow.

TODO before production: replace this with proper encryption, key rotation, audit trails, account verification, and per-user auth.

## Strategy

Synthetic Momentum Breakout v1 uses tick-built candles, EMA 9, EMA 21, EMA 50, RSI 14, ATR 14, and recent high/low breakout checks. It emits `CALL`, `PUT`, or `NO_TRADE` with a reason. It does not claim or guarantee profit.

Default bot config:

- symbol `1HZ100V`
- stake `1`
- currency `USD`
- duration `5`
- duration unit `t`
- candle size `20` ticks
- cooldown `90` seconds
- max trades per day `20`
- max daily loss `10`
- max consecutive losses `3`

## Production Hardening TODOs

- Replace demo-user middleware with real auth and authorization.
- Encrypt Deriv tokens with KMS-backed envelope encryption.
- Add Redis queues/locks for distributed worker coordination.
- Make contract monitoring idempotent and settlement-aware.
- Add balance checks from authorized Deriv account data.
- Add alerting, audit logs, rate limits, and stricter input validation.
- Add deployment-specific secrets management.
