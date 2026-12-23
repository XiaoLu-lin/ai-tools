import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { buildApp } from "./app.js";
import { loadConfig } from "./config.js";
import { migrate } from "./db/migrate.js";
import { openDatabase } from "./db/open.js";
import { seed } from "./db/seed.js";
import { createVisitService, purgeExpiredVisits } from "./modules/visits/service.js";

function loadLocalEnv(): void {
  if (typeof process.loadEnvFile !== "function") return;
  const candidates = [resolve(process.cwd(), ".env"), resolve(process.cwd(), "../.env")];
  for (const file of candidates) {
    if (!existsSync(file)) continue;
    try {
      process.loadEnvFile(file);
    } catch {
      // 本地 .env 无法解析时忽略，交由 loadConfig 校验必填项
    }
  }
}

async function main(): Promise<void> {
  loadLocalEnv();
  const config = loadConfig();
  const db = openDatabase(config.dbPath);
  migrate(db);
  seed(db);

  const logger = {
    level: config.logLevel,
    ...(process.stdout.isTTY
      ? {
          transport: {
            target: "pino-pretty",
            options: { translateTime: "SYS:HH:MM:ss", ignore: "pid,hostname" }
          }
        }
      : {})
  };

  const app = await buildApp(config, db, { logger });

  const visitService = createVisitService(config);
  const purgeVisits = () => {
    try {
      const removed = purgeExpiredVisits(db, config, visitService, Date.now());
      if (removed > 0) app.log.info(`已清理 ${removed} 条过期访问流水`);
    } catch (error) {
      app.log.warn({ err: error }, "清理过期访问流水失败");
    }
  };
  purgeVisits();
  const purgeTimer = setInterval(purgeVisits, 6 * 60 * 60 * 1000);
  purgeTimer.unref();

  const shutdown = async () => {
    clearInterval(purgeTimer);
    try {
      await app.close();
      db.close();
    } finally {
      process.exit(0);
    }
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  await app.listen({ host: config.host, port: config.port });
  app.log.info(`ai-tools backend 已启动：http://${config.host}:${config.port}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
