import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { DB } from "../db/client.js";
import type { AppConfig } from "../config.js";
import { AppError } from "./response.js";
import { unixNow } from "../shared/time.js";

export const SESSION_COOKIE = "ht_admin_session";

interface SessionRow {
  token_hash: string;
  created_at: number;
  expires_at: number;
  ip: string;
  user_agent: string;
}

export interface AdminSession {
  token: string;
  expiresAt: number;
}

export interface AuthService {
  verifyPassword(password: string): boolean;
  createSession(ip: string, userAgent: string, now?: number): AdminSession;
  verifySession(token: string, now?: number): AdminSession | null;
  readSession(request: FastifyRequest, now?: number): AdminSession | null;
  destroySession(token: string): void;
  setSessionCookie(reply: FastifyReply, token: string): void;
  clearSessionCookie(reply: FastifyReply): void;
}

declare module "fastify" {
  interface FastifyRequest {
    adminSession?: AdminSession;
  }
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createAuthService(
  db: DB,
  config: Pick<AppConfig, "adminPassword" | "cookieSecure" | "sessionDays">
): AuthService {
  const salt = randomBytes(16);
  const expected = scryptSync(config.adminPassword, salt, 64);
  const sessionSeconds = config.sessionDays * 86400;

  const service: AuthService = {
    verifyPassword(password: string): boolean {
      const candidate = scryptSync(password, salt, 64);
      return timingSafeEqual(candidate, expected);
    },

    createSession(ip: string, userAgent: string, now: number = unixNow()): AdminSession {
      const token = randomBytes(32).toString("base64url");
      const expiresAt = now + sessionSeconds;
      db.prepare("DELETE FROM admin_sessions WHERE expires_at <= ?").run(now);
      db.prepare(
        `INSERT INTO admin_sessions (token_hash, created_at, expires_at, ip, user_agent)
         VALUES (?, ?, ?, ?, ?)`
      ).run(hashToken(token), now, expiresAt, ip.slice(0, 64), userAgent.slice(0, 300));
      return { token, expiresAt };
    },

    verifySession(token: string, now: number = unixNow()): AdminSession | null {
      if (!token) return null;
      const row = db
        .prepare("SELECT * FROM admin_sessions WHERE token_hash = ?")
        .get(hashToken(token)) as SessionRow | undefined;
      if (!row) return null;
      if (row.expires_at <= now) {
        db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").run(row.token_hash);
        return null;
      }
      return { token, expiresAt: row.expires_at };
    },

    readSession(request: FastifyRequest, now: number = unixNow()): AdminSession | null {
      const token = request.cookies?.[SESSION_COOKIE];
      if (!token) return null;
      return service.verifySession(token, now);
    },

    destroySession(token: string): void {
      db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").run(hashToken(token));
    },

    setSessionCookie(reply: FastifyReply, token: string): void {
      reply.setCookie(SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: config.cookieSecure,
        maxAge: sessionSeconds
      });
    },

    clearSessionCookie(reply: FastifyReply): void {
      reply.clearCookie(SESSION_COOKIE, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: config.cookieSecure
      });
    }
  };

  return service;
}

/** 受保护接口的 preHandler：无有效会话时返回真实 HTTP 401 + envelope。 */
export function createRequireAdmin(auth: AuthService, now: () => number = unixNow) {
  return async function requireAdmin(request: FastifyRequest): Promise<void> {
    const session = auth.readSession(request, now());
    if (!session) {
      throw new AppError(401, "登录已失效，请重新登录", { httpStatus: 401 });
    }
    request.adminSession = session;
  };
}
