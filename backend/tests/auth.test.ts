import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.js";
import {
  TEST_PASSWORD,
  adminInject,
  createTestContext,
  login,
  type TestContext
} from "./helpers.js";

let ctx: TestContext;

beforeEach(async () => {
  ctx = await createTestContext();
});

afterEach(async () => {
  await ctx.close();
});

describe("配置校验", () => {
  it("缺少 HT_ADMIN_PASSWORD 时启动失败", () => {
    expect(() => loadConfig({} as NodeJS.ProcessEnv)).toThrow(/HT_ADMIN_PASSWORD/);
  });

  it("密码少于 10 位时启动失败", () => {
    expect(() => loadConfig({ HT_ADMIN_PASSWORD: "short" } as NodeJS.ProcessEnv)).toThrow(/至少需要 10 位/);
  });

  it("默认值正确", () => {
    const config = loadConfig({ HT_ADMIN_PASSWORD: "0123456789" } as NodeJS.ProcessEnv);
    expect(config.port).toBe(3000);
    expect(config.sessionDays).toBe(7);
    expect(config.loginMaxAttempts).toBe(5);
    expect(config.loginLockMinutes).toBe(15);
    expect(config.cookieSecure).toBe(false);
    expect(config.trustProxy).toBe(false);
    expect(config.maxUploadMb).toBe(2);
  });
});

describe("管理员认证", () => {
  it("未登录访问受保护接口返回真实 HTTP 401 + envelope", async () => {
    const res = await ctx.app.inject({ method: "GET", url: "/api/auth/me" });
    expect(res.statusCode).toBe(401);
    const body = res.json();
    expect(body).toMatchObject({ success: false, data: null, statusCode: 401 });
    expect(body.alertMsg).toContain("登录");
    expect(typeof body.traceLogId).toBe("string");
  });

  it("未登录访问任意管理接口都返回 401", async () => {
    for (const [method, url] of [
      ["GET", "/api/admin/tools"],
      ["POST", "/api/admin/tools"],
      ["GET", "/api/admin/articles"],
      ["GET", "/api/admin/categories"],
      ["PUT", "/api/admin/categories"],
      ["GET", "/api/admin/site-settings"],
      ["PUT", "/api/admin/site-settings"],
      ["POST", "/api/admin/uploads"]
    ] as const) {
      const res = await ctx.app.inject({ method, url, payload: method === "GET" ? undefined : {} });
      expect(res.statusCode, `${method} ${url}`).toBe(401);
      expect(res.json().success).toBe(false);
    }
  });

  it("密码错误返回业务失败（HTTP 200 + statusCode 401），不下发 Cookie", async () => {
    const res = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { password: "wrong-password-000" }
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(false);
    expect(body.statusCode).toBe(401);
    expect(body.alertMsg).toContain("密码错误");
    expect(res.headers["set-cookie"]).toBeUndefined();
  });

  it("登录成功下发 HttpOnly Cookie，/api/auth/me 返回会话信息", async () => {
    const res = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { password: TEST_PASSWORD }
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(true);
    expect(body.data.expiresAt).toBe(ctx.clock.now + 7 * 86400);

    const setCookie = String(res.headers["set-cookie"]);
    expect(setCookie).toContain("ht_admin_session=");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Path=/");
    expect(setCookie).not.toContain("Secure");

    const cookie = setCookie.split(";")[0]!;
    const me = await ctx.app.inject({ method: "GET", url: "/api/auth/me", headers: { cookie } });
    expect(me.statusCode).toBe(200);
    expect(me.json()).toMatchObject({
      success: true,
      data: { authenticated: true, expiresAt: ctx.clock.now + 7 * 86400 }
    });
  });

  it("HT_COOKIE_SECURE=true 时 Cookie 带 Secure", async () => {
    const secureCtx = await createTestContext({ cookieSecure: true });
    try {
      const res = await secureCtx.app.inject({
        method: "POST",
        url: "/api/auth/login",
        payload: { password: TEST_PASSWORD }
      });
      expect(String(res.headers["set-cookie"])).toContain("Secure");
    } finally {
      await secureCtx.close();
    }
  });

  it("登出后会话失效", async () => {
    const cookie = await login(ctx.app);
    const out = await adminInject(ctx, cookie, { method: "POST", url: "/api/auth/logout" });
    expect(out.statusCode).toBe(200);
    expect(out.json().success).toBe(true);
    expect(String(out.headers["set-cookie"])).toContain("ht_admin_session=;");

    const me = await ctx.app.inject({ method: "GET", url: "/api/auth/me", headers: { cookie } });
    expect(me.statusCode).toBe(401);
  });

  it("会话过期后返回 401", async () => {
    const cookie = await login(ctx.app);
    ctx.clock.now += 7 * 86400 - 1;
    const stillValid = await ctx.app.inject({ method: "GET", url: "/api/auth/me", headers: { cookie } });
    expect(stillValid.statusCode).toBe(200);

    ctx.clock.now += 1;
    const expired = await ctx.app.inject({ method: "GET", url: "/api/auth/me", headers: { cookie } });
    expect(expired.statusCode).toBe(401);
  });

  it("伪造的 token 无效", async () => {
    const res = await ctx.app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie: "ht_admin_session=forged-token" }
    });
    expect(res.statusCode).toBe(401);
  });
});

describe("登录失败限流", () => {
  it("连续失败达到上限后锁定，正确密码也会被拒绝，窗口滑过后恢复", async () => {
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const res = await ctx.app.inject({
        method: "POST",
        url: "/api/auth/login",
        payload: { password: "wrong-password-000" }
      });
      expect(res.json().statusCode).toBe(401);
    }

    const locked = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { password: TEST_PASSWORD }
    });
    expect(locked.statusCode).toBe(200);
    expect(locked.json().success).toBe(false);
    expect(locked.json().statusCode).toBe(423);
    expect(locked.json().alertMsg).toMatch(/分钟/);
    expect(locked.headers["set-cookie"]).toBeUndefined();

    ctx.clock.now += 15 * 60 + 1;
    const unlocked = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { password: TEST_PASSWORD }
    });
    expect(unlocked.json().success).toBe(true);
  });

  it("登录成功会清空失败计数", async () => {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      await ctx.app.inject({ method: "POST", url: "/api/auth/login", payload: { password: "wrong-password-000" } });
    }
    await login(ctx.app);
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const res = await ctx.app.inject({
        method: "POST",
        url: "/api/auth/login",
        payload: { password: "wrong-password-000" }
      });
      expect(res.json().statusCode).toBe(401);
    }
    const final = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { password: TEST_PASSWORD }
    });
    expect(final.json().success).toBe(true);
  });

  it("多个失败记录滑出窗口后逐条释放", async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await ctx.app.inject({ method: "POST", url: "/api/auth/login", payload: { password: "wrong-password-000" } });
      ctx.clock.now += 60;
    }
    // 5 条失败跨 4 分钟：最后一条在第 5 分钟，锁定解锁时间 = 最早一条 + 15 分钟
    const firstUnlock = 15 * 60 - 4 * 60; // 从当前时刻起算的等待
    ctx.clock.now += firstUnlock;
    const res = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { password: TEST_PASSWORD }
    });
    expect(res.json().success).toBe(true);
  });

  it("HT_TRUST_PROXY=true 时按 X-Real-IP 区分来源", async () => {
    const proxyCtx = await createTestContext({ trustProxy: true });
    try {
      const ipA = { "x-real-ip": "203.0.113.10" };
      const ipB = { "x-real-ip": "203.0.113.20" };
      for (let attempt = 0; attempt < 5; attempt += 1) {
        await proxyCtx.app.inject({
          method: "POST",
          url: "/api/auth/login",
          payload: { password: "wrong-password-000" },
          headers: ipA
        });
      }
      const lockedA = await proxyCtx.app.inject({
        method: "POST",
        url: "/api/auth/login",
        payload: { password: TEST_PASSWORD },
        headers: ipA
      });
      expect(lockedA.json().statusCode).toBe(423);

      const okB = await proxyCtx.app.inject({
        method: "POST",
        url: "/api/auth/login",
        payload: { password: TEST_PASSWORD },
        headers: ipB
      });
      expect(okB.json().success).toBe(true);
    } finally {
      await proxyCtx.close();
    }
  });
});
