import { z } from "zod";

const optionalUrl = z.preprocess(value => value === "" ? undefined : value, z.string().url().optional());
const schema = z.object({
  DATABASE_URL: z.string().url(),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  CRON_SECRET: z.string().min(32).optional(),
  REDIS_URL: optionalUrl,
  API_PORT: z.coerce.number().int().positive().default(Number(process.env.PORT) || 4000),
  WEB_ORIGIN: z.string().url().default("http://localhost:3000"),
  R2_ACCOUNT_ID: z.string().optional(), R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(), R2_BUCKET_NAME: z.string().optional(),
  R2_PUBLIC_BASE_URL: optionalUrl,
  FIREBASE_PROJECT_ID: z.string().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
});
export const env = schema.parse(process.env);
