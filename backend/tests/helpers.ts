import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { FastifyInstance, InjectOptions, LightMyRequestResponse } from "fastify";
import { buildApp } from "../src/app.js";
import type { AppConfig } from "../src/config.js";
import type { DB } from "../src/db/client.js";
import { migrate } from "../src/db/migrate.js";
import { openDatabase } from "../src/db/open.js";
import { seed } from "../src/db/seed.js";

export const TEST_PASSWORD = "test-password-123";

export interface TestContext {
  app: FastifyInstance;
  db: DB;
  config: AppConfig;
  uploadDir: string;
  clock: { now: number };
  close(): Promise<void>;
}

export async function createTestContext(overrides: Partial<AppConfig> = {}): Promise<TestContext> {
  const uploadDir = mkdtempSync(join(tmpdir(), "ai-tools-test-"));
  const clock = { now: 1_800_000_000 };
  const config: AppConfig = {
    host: "127.0.0.1",
    port: 0,
    dbPath: ":memory:",
    uploadDir,
    adminPassword: TEST_PASSWORD,
    cookieSecure: false,
    sessionDays: 7,
    loginMaxAttempts: 5,
    loginLockMinutes: 15,
    trustProxy: false,
    corsOrigins: [],
    maxUploadMb: 2,
    logLevel: "silent",
    visitTrackingEnabled: true,
    visitRetentionDays: 180,
    statsTimezone: "Asia/Shanghai",
    visitIpMode: "full",
    visitMaxPerMinute: 60,
    geoipDataDir: "",
    ...overrides
  };
  const db = openDatabase(":memory:");
  migrate(db);
  seed(db);
  const app = await buildApp(config, db, { now: () => clock.now });
  return {
    app,
    db,
    config,
    uploadDir,
    clock,
    async close() {
      await app.close();
      db.close();
      rmSync(uploadDir, { recursive: true, force: true });
    }
  };
}

export async function login(
  app: FastifyInstance,
  password: string = TEST_PASSWORD,
  headers: Record<string, string> = {}
): Promise<string> {
  const res = await app.inject({ method: "POST", url: "/api/auth/login", payload: { password }, headers });
  const setCookie = res.headers["set-cookie"];
  const raw = Array.isArray(setCookie) ? setCookie[0] : setCookie;
  const body = res.json() as { success: boolean };
  if (res.statusCode !== 200 || body.success !== true || !raw) {
    throw new Error(`login failed: ${res.statusCode} ${res.body}`);
  }
  return raw.split(";")[0]!;
}

export function toolPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    name: "示例工具",
    description: "一个示例工具",
    url: "https://example.com",
    demoUrl: "",
    image: "",
    category: "AI Tools",
    tags: ["示例"],
    githubLanguage: "",
    githubLicense: "",
    featured: false,
    content: "",
    ...overrides
  };
}

export function articlePayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    title: "Hello World Article",
    slug: "",
    summary: "摘要",
    content: "# 正文\n\n内容",
    coverImage: "",
    category: "",
    tags: [],
    published: true,
    ...overrides
  };
}

export function auth(cookie: string): Record<string, string> {
  return { cookie };
}

export async function adminInject(
  ctx: TestContext,
  cookie: string,
  options: InjectOptions
): Promise<LightMyRequestResponse> {
  const headers: Record<string, string> = { ...(options.headers as Record<string, string> | undefined), ...auth(cookie) };
  return ctx.app.inject({ ...options, headers });
}
