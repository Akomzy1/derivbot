CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "name" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DerivAccount" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "accountId" TEXT,
  "tokenCiphertext" TEXT,
  "tokenLast4" TEXT,
  "isDemo" BOOLEAN NOT NULL DEFAULT true,
  "isEnabled" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DerivAccount_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Bot" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "derivAccountId" TEXT,
  "name" TEXT NOT NULL,
  "symbol" TEXT NOT NULL DEFAULT '1HZ100V',
  "status" TEXT NOT NULL DEFAULT 'STOPPED',
  "isEnabled" BOOLEAN NOT NULL DEFAULT false,
  "demoOnly" BOOLEAN NOT NULL DEFAULT true,
  "stake" DECIMAL(65,30) NOT NULL DEFAULT 1,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "duration" INTEGER NOT NULL DEFAULT 5,
  "durationUnit" TEXT NOT NULL DEFAULT 't',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Bot_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StrategyConfig" (
  "id" TEXT NOT NULL,
  "botId" TEXT NOT NULL,
  "candleSizeTicks" INTEGER NOT NULL DEFAULT 20,
  "emaFast" INTEGER NOT NULL DEFAULT 9,
  "emaMedium" INTEGER NOT NULL DEFAULT 21,
  "emaTrend" INTEGER NOT NULL DEFAULT 50,
  "rsiPeriod" INTEGER NOT NULL DEFAULT 14,
  "atrPeriod" INTEGER NOT NULL DEFAULT 14,
  "breakoutLookback" INTEGER NOT NULL DEFAULT 5,
  "cooldownSeconds" INTEGER NOT NULL DEFAULT 90,
  "maxTradesPerDay" INTEGER NOT NULL DEFAULT 20,
  "maxDailyLoss" DECIMAL(65,30) NOT NULL DEFAULT 10,
  "maxConsecutiveLosses" INTEGER NOT NULL DEFAULT 3,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "StrategyConfig_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Trade" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "botId" TEXT NOT NULL,
  "derivContractId" TEXT,
  "proposalId" TEXT,
  "symbol" TEXT NOT NULL,
  "direction" TEXT NOT NULL,
  "stake" DECIMAL(65,30) NOT NULL,
  "currency" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRY_RUN',
  "entryPrice" DECIMAL(65,30),
  "exitPrice" DECIMAL(65,30),
  "profit" DECIMAL(65,30),
  "reason" TEXT,
  "isDryRun" BOOLEAN NOT NULL DEFAULT true,
  "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "closedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Trade_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BotLog" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "botId" TEXT,
  "level" TEXT NOT NULL DEFAULT 'info',
  "message" TEXT NOT NULL,
  "meta" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BotLog_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "DerivAccount_userId_idx" ON "DerivAccount"("userId");
CREATE INDEX "DerivAccount_accountId_idx" ON "DerivAccount"("accountId");
CREATE INDEX "Bot_userId_status_idx" ON "Bot"("userId", "status");
CREATE INDEX "Bot_symbol_idx" ON "Bot"("symbol");
CREATE UNIQUE INDEX "StrategyConfig_botId_key" ON "StrategyConfig"("botId");
CREATE INDEX "Trade_botId_openedAt_idx" ON "Trade"("botId", "openedAt");
CREATE INDEX "Trade_userId_openedAt_idx" ON "Trade"("userId", "openedAt");
CREATE INDEX "Trade_status_idx" ON "Trade"("status");
CREATE INDEX "BotLog_botId_createdAt_idx" ON "BotLog"("botId", "createdAt");
CREATE INDEX "BotLog_userId_createdAt_idx" ON "BotLog"("userId", "createdAt");

ALTER TABLE "DerivAccount" ADD CONSTRAINT "DerivAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Bot" ADD CONSTRAINT "Bot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Bot" ADD CONSTRAINT "Bot_derivAccountId_fkey" FOREIGN KEY ("derivAccountId") REFERENCES "DerivAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "StrategyConfig" ADD CONSTRAINT "StrategyConfig_botId_fkey" FOREIGN KEY ("botId") REFERENCES "Bot"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Trade" ADD CONSTRAINT "Trade_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Trade" ADD CONSTRAINT "Trade_botId_fkey" FOREIGN KEY ("botId") REFERENCES "Bot"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BotLog" ADD CONSTRAINT "BotLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BotLog" ADD CONSTRAINT "BotLog_botId_fkey" FOREIGN KEY ("botId") REFERENCES "Bot"("id") ON DELETE CASCADE ON UPDATE CASCADE;
