import type { DB } from "../db/client.js";
import { unixNow } from "../shared/time.js";

export interface LoginLockState {
  locked: boolean;
  retryMinutes: number;
}

export interface LoginGuardOptions {
  maxAttempts: number;
  lockMinutes: number;
}

export interface LoginGuard {
  check(ip: string, now?: number): LoginLockState;
  recordFailure(ip: string, now?: number): void;
  recordSuccess(ip: string, now?: number): void;
}

/**
 * 登录失败滑动窗口限流：
 * 同一 IP 在 lockMinutes 窗口内失败次数达到 maxAttempts 即锁定，
 * 随着最早的失败记录滑出窗口自动解锁。
 */
export function createLoginGuard(db: DB, options: LoginGuardOptions): LoginGuard {
  const windowSeconds = options.lockMinutes * 60;

  function cleanup(now: number): void {
    db.prepare("DELETE FROM admin_login_attempts WHERE created_at <= ?").run(now - windowSeconds * 4);
  }

  return {
    check(ip: string, now: number = unixNow()): LoginLockState {
      const rows = db
        .prepare(
          `SELECT created_at FROM admin_login_attempts
           WHERE ip = ? AND success = 0 AND created_at > ?
           ORDER BY created_at DESC, id DESC`
        )
        .all(ip, now - windowSeconds) as { created_at: number }[];
      if (rows.length < options.maxAttempts) {
        return { locked: false, retryMinutes: 0 };
      }
      const pivot = rows[options.maxAttempts - 1]!;
      const unlockAt = pivot.created_at + windowSeconds;
      return { locked: true, retryMinutes: Math.max(1, Math.ceil((unlockAt - now) / 60)) };
    },

    recordFailure(ip: string, now: number = unixNow()): void {
      cleanup(now);
      db.prepare("INSERT INTO admin_login_attempts (ip, created_at, success) VALUES (?, ?, 0)").run(ip, now);
    },

    recordSuccess(ip: string, now: number = unixNow()): void {
      cleanup(now);
      db.prepare("DELETE FROM admin_login_attempts WHERE ip = ? AND success = 0").run(ip);
      db.prepare("INSERT INTO admin_login_attempts (ip, created_at, success) VALUES (?, ?, 1)").run(ip, now);
    }
  };
}
