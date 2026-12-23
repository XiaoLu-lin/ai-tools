import Fastify, { type FastifyInstance } from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import { mkdirSync } from "node:fs";
import type { AppConfig } from "./config.js";
import type { DB } from "./db/client.js";
import type { AppContext } from "./app-context.js";
import { createAuthService, createRequireAdmin } from "./core/auth.js";
import { registerCsrfGuard } from "./core/csrf.js";
import { createLoginGuard } from "./core/login-guard.js";
import { AppError, fail } from "./core/response.js";
import { unixNow } from "./shared/time.js";
import { registerHealthRoutes } from "./modules/health/routes.js";
import { registerAuthRoutes } from "./modules/auth/routes.js";
import { registerPublicRoutes } from "./modules/public/routes.js";
import { registerAdminToolRoutes } from "./modules/tools/routes.js";
import { registerAdminArticleRoutes, registerPublicArticleRoutes } from "./modules/articles/routes.js";
import { registerAdminCategoryRoutes } from "./modules/categories/routes.js";
import { registerSettingsRoutes } from "./modules/settings/routes.js";
import { registerUploadRoutes } from "./modules/uploads/routes.js";
import { registerVisitRoutes } from "./modules/visits/routes.js";

export interface BuildAppOptions {
  logger?: boolean | Record<string, unknown>;
  /** 可注入的秒级时钟（测试会话过期/登录限流时使用） */
  now?: () => number;
}

export async function buildApp(
  config: AppConfig,
  db: DB,
  options: BuildAppOptions = {}
): Promise<FastifyInstance> {
  const app = Fastify({
    logger: (options.logger ?? false) as boolean,
    trustProxy: config.trustProxy,
    bodyLimit: 1024 * 1024
  });

  const now = options.now ?? unixNow;
  const auth = createAuthService(db, config);
  const loginGuard = createLoginGuard(db, {
    maxAttempts: config.loginMaxAttempts,
    lockMinutes: config.loginLockMinutes
  });
  const ctx: AppContext = {
    config,
    db,
    auth,
    loginGuard,
    requireAdmin: createRequireAdmin(auth, now),
    now,
    isoNow: () => new Date(now() * 1000).toISOString()
  };

  await app.register(cookie);
  await app.register(helmet, {
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" }
  });
  if (config.corsOrigins.length > 0) {
    await app.register(cors, { origin: config.corsOrigins, credentials: true });
  }
  await app.register(multipart, {
    limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 1, fields: 10 }
  });

  mkdirSync(config.uploadDir, { recursive: true });
  await app.register(fastifyStatic, {
    root: config.uploadDir,
    prefix: "/uploads/",
    maxAge: "30d"
  });

  registerCsrfGuard(app);

  registerHealthRoutes(app);
  registerAuthRoutes(app, ctx);
  registerPublicRoutes(app, ctx);
  registerSettingsRoutes(app, ctx);
  registerPublicArticleRoutes(app, ctx);
  registerAdminToolRoutes(app, ctx);
  registerAdminArticleRoutes(app, ctx);
  registerAdminCategoryRoutes(app, ctx);
  registerUploadRoutes(app, ctx);
  registerVisitRoutes(app, ctx);

  app.setNotFoundHandler((request, reply) => {
    reply.code(404).send(fail(404, "接口不存在", undefined, request.id));
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      return reply
        .code(error.httpStatus)
        .send(fail(error.statusCode, error.alertMsg, error.errorMsg, request.id));
    }
    const err = error as { statusCode?: number; message?: string };
    const statusCode = typeof err.statusCode === "number" ? err.statusCode : 500;
    if (statusCode >= 400 && statusCode < 500) {
      const alertMsg = statusCode === 413 ? "请求内容过大" : "请求格式不正确";
      return reply.code(statusCode).send(fail(statusCode, alertMsg, err.message, request.id));
    }
    request.log.error(error);
    return reply.code(500).send(fail(500, "服务暂时不可用，请稍后重试", err.message, request.id));
  });

  return app;
}
