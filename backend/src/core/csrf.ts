import type { FastifyInstance } from "fastify";
import { fail } from "./response.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF 防护：非安全方法的 /api/* 请求，若带 Origin（或 Referer），
 * 其 host 必须与请求的 Host 同源；不匹配直接 HTTP 403。
 * 无 Origin/Referer 的请求（curl、服务端脚本）放行。
 */
export function registerCsrfGuard(app: FastifyInstance): void {
  app.addHook("onRequest", async (request, reply) => {
    if (!request.url.startsWith("/api/")) return;
    if (SAFE_METHODS.has(request.method)) return;

    const source = request.headers.origin || request.headers.referer;
    if (!source) return;

    let sourceHost: string;
    try {
      sourceHost = new URL(source).host.toLowerCase();
    } catch {
      return reply.code(403).send(fail(403, "请求来源不合法", undefined, request.id));
    }

    const host = (request.headers.host ?? "").toLowerCase();
    if (!host || sourceHost !== host) {
      return reply.code(403).send(fail(403, "请求来源不合法", undefined, request.id));
    }
  });
}
