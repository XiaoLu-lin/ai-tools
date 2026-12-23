import { z } from "zod";
import type { VisitIpMode } from "./shared/types.js";

const booleanString = (defaultValue: "true" | "false") =>
  z
    .enum(["true", "false"], { error: "只能是 true 或 false" })
    .default(defaultValue)
    .transform((value) => value === "true");

function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const envSchema = z.object({
  HT_HOST: z.string().min(1).default("0.0.0.0"),
  HT_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  HT_DB_PATH: z.string().min(1).default("./data/htools.db"),
  HT_UPLOAD_DIR: z.string().min(1).default("./data/uploads"),
  HT_ADMIN_PASSWORD: z
    .string({ error: "必须设置管理员密码" })
    .min(10, "管理员密码至少需要 10 位")
    .max(200, "管理员密码不能超过 200 位"),
  HT_COOKIE_SECURE: booleanString("false"),
  HT_SESSION_DAYS: z.coerce.number().int().min(1).max(365).default(7),
  HT_LOGIN_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(100).default(5),
  HT_LOGIN_LOCK_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
  HT_TRUST_PROXY: booleanString("false"),
  HT_CORS_ORIGINS: z.string().default(""),
  HT_MAX_UPLOAD_MB: z.coerce.number().int().min(1).max(20).default(2),
  HT_LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  HT_TRACK_ENABLED: booleanString("true"),
  HT_TRACK_RETENTION_DAYS: z.coerce.number().int().min(0).max(3650).default(180),
  HT_STATS_TIMEZONE: z
    .string()
    .trim()
    .min(1, "时区不能为空")
    .default("Asia/Shanghai")
    .refine(isValidTimeZone, "不是有效的 IANA 时区标识（如 Asia/Shanghai）"),
  HT_TRACK_IP_MODE: z.enum(["full", "masked", "hash"], { error: "只能是 full、masked 或 hash" }).default("full"),
  HT_TRACK_MAX_PER_MINUTE: z.coerce.number().int().min(1).max(6000).default(60),
  HT_GEOIP_DATA_DIR: z.string().trim().default("")
});

export interface AppConfig {
  host: string;
  port: number;
  dbPath: string;
  uploadDir: string;
  adminPassword: string;
  cookieSecure: boolean;
  sessionDays: number;
  loginMaxAttempts: number;
  loginLockMinutes: number;
  trustProxy: boolean;
  corsOrigins: string[];
  maxUploadMb: number;
  logLevel: string;
  visitTrackingEnabled: boolean;
  visitRetentionDays: number;
  statsTimezone: string;
  visitIpMode: VisitIpMode;
  visitMaxPerMinute: number;
  /** 留空表示使用后端内置的 resources/ 目录 */
  geoipDataDir: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const detail = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "(env)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`环境变量配置错误：${detail}`);
  }
  const value = parsed.data;
  return {
    host: value.HT_HOST,
    port: value.HT_PORT,
    dbPath: value.HT_DB_PATH,
    uploadDir: value.HT_UPLOAD_DIR,
    adminPassword: value.HT_ADMIN_PASSWORD,
    cookieSecure: value.HT_COOKIE_SECURE,
    sessionDays: value.HT_SESSION_DAYS,
    loginMaxAttempts: value.HT_LOGIN_MAX_ATTEMPTS,
    loginLockMinutes: value.HT_LOGIN_LOCK_MINUTES,
    trustProxy: value.HT_TRUST_PROXY,
    corsOrigins: value.HT_CORS_ORIGINS.split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    maxUploadMb: value.HT_MAX_UPLOAD_MB,
    logLevel: value.HT_LOG_LEVEL,
    visitTrackingEnabled: value.HT_TRACK_ENABLED,
    visitRetentionDays: value.HT_TRACK_RETENTION_DAYS,
    statsTimezone: value.HT_STATS_TIMEZONE,
    visitIpMode: value.HT_TRACK_IP_MODE,
    visitMaxPerMinute: value.HT_TRACK_MAX_PER_MINUTE,
    geoipDataDir: value.HT_GEOIP_DATA_DIR
  };
}
