import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.upsert({
    where: { email: "demo@derivbot.local" },
    update: {},
    create: { email: "demo@derivbot.local", name: "Demo User" }
  });

  const account = await prisma.derivAccount.upsert({
    where: { id: "demo-deriv-account" },
    update: { userId: user.id },
    create: {
      id: "demo-deriv-account",
      userId: user.id,
      label: "Demo Deriv Account",
      accountId: "DEMO",
      isDemo: true
    }
  });

  const bot = await prisma.bot.upsert({
    where: { id: "demo-bot" },
    update: {
      userId: user.id,
      derivAccountId: account.id
    },
    create: {
      id: "demo-bot",
      userId: user.id,
      derivAccountId: account.id,
      name: "Synthetic Momentum Breakout v1",
      symbol: "1HZ100V",
      isEnabled: false,
      demoOnly: true,
      stake: 1,
      currency: "USD",
      duration: 5,
      durationUnit: "t",
      strategyConfig: {
        create: {
          candleSizeTicks: 20,
          emaFast: 9,
          emaMedium: 21,
          emaTrend: 50,
          rsiPeriod: 14,
          atrPeriod: 14,
          breakoutLookback: 5,
          cooldownSeconds: 90,
          maxTradesPerDay: 20,
          maxDailyLoss: 10,
          maxConsecutiveLosses: 3
        }
      }
    }
  });

  await prisma.botLog.create({
    data: {
      userId: user.id,
      botId: bot.id,
      level: "info",
      message: "Demo seed complete. Bot starts disabled and dry-run safe."
    }
  });
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
