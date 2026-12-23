import type { FastifyInstance } from "fastify";
import type { AppContext } from "../../app-context.js";
import { SESSION_COOKIE } from "../../core/auth.js";
import { getClientIp } from "../../core/request-ip.js";
import { AppError, ok } from "../../core/response.js";
import { validate } from "../../core/validate.js";
import { loginSchema } from "../../shared/schema.js";

export function registerAuthRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.post("/api/auth/login", async (request, reply) => {
    const body = validate(loginSchema, request.body);
    const ip = getClientIp(request, ctx.config.trustProxy);
    const now = ctx.now();

    const lockState = ctx.loginGuard.check(ip, now);
    if (lockState.locked) {
      throw new AppError(423, `密码尝试次数过多，请 ${lockState.retryMinutes} 分钟后再试`);
    }

    if (!ctx.auth.verifyPassword(body.password)) {
      ctx.loginGuard.recordFailure(ip, now);
      throw new AppError(401, "密码错误，请重新输入");
    }

    ctx.loginGuard.recordSuccess(ip, now);
    const session = ctx.auth.createSession(ip, String(request.headers["user-agent"] ?? ""), now);
    ctx.auth.setSessionCookie(reply, session.token);
    return ok({ expiresAt: session.expiresAt });
  });

  app.post("/api/auth/logout", async (request, reply) => {
    const token = request.cookies?.[SESSION_COOKIE];
    if (token) ctx.auth.destroySession(token);
    ctx.auth.clearSessionCookie(reply);
    return ok(null);
  });

  app.get("/api/auth/me", { preHandler: ctx.requireAdmin }, async (request) => {
    return ok({ authenticated: true, expiresAt: request.adminSession!.expiresAt });
  });
}
