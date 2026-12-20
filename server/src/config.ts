import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().default("127.0.0.1"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  CORS_ORIGIN: z.string().url().default("http://localhost:8080"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must contain at least 32 characters"),
  DB_HOST: z.string().default("127.0.0.1"),
  DB_PORT: z.coerce.number().int().min(1).max(65535).default(3306),
  DB_NAME: z.string().min(1).default("driftbound"),
  DB_USER: z.string().min(1).default("root"),
  DB_PASSWORD: z.string().default(""),
  DB_CONNECTION_LIMIT: z.coerce.number().int().min(1).max(100).default(10),
  REFRESH_TOKEN_DAYS: z.coerce.number().int().min(1).max(90).default(30)
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid server environment:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}
export const config = parsed.data;
