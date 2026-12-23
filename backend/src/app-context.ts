import type { FastifyRequest } from "fastify";
import type { AppConfig } from "./config.js";
import type { AuthService } from "./core/auth.js";
import type { LoginGuard } from "./core/login-guard.js";
import type { DB } from "./db/client.js";

export interface AppContext {
  config: AppConfig;
  db: DB;
  auth: AuthService;
  loginGuard: LoginGuard;
  requireAdmin: (request: FastifyRequest) => Promise<void>;
  now: () => number;
  isoNow: () => string;
}
