import "dotenv/config";
import { z } from "zod";

const boolString = z
  .string()
  .default("false")
  .transform((value) => value.toLowerCase() === "true");

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
  DERIV_APP_ID: z.string().min(1).default("1089"),
  DERIV_WS_PUBLIC_URL: z.string().url().default("wss://ws.derivws.com/websockets/v3?app_id=1089"),
  DERIV_WS_AUTH_URL: z.string().url().default("wss://ws.derivws.com/websockets/v3?app_id=1089"),
  BOT_DRY_RUN: boolString.default("true"),
  ALLOW_LIVE_TRADING: boolString.default("false"),
  JWT_SECRET: z.string().min(8).default("replace-me-before-production"),
  API_PORT: z.coerce.number().int().positive().default(4000),
  NEXT_PUBLIC_API_URL: z.string().url().default("http://localhost:4000")
});

export type AppEnv = z.infer<typeof schema>;

export function loadEnv(): AppEnv {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    throw new Error(`Invalid environment: ${details}`);
  }
  return parsed.data;
}
