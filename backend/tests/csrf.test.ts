import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestContext, login, toolPayload, type TestContext } from "./helpers.js";

let ctx: TestContext;

beforeEach(async () => {
  ctx = await createTestContext();
});

afterEach(async () => {
  await ctx.close();
});

describe("CSRF 来源校验", () => {
  it("跨站 Origin 的 POST 返回 HTTP 403", async () => {
    const res = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { password: "anything-123" },
      headers: { host: "localhost:3000", origin: "http://evil.example" }
    });
    expect(res.statusCode).toBe(403);
    expect(res.json()).toMatchObject({ success: false, statusCode: 403 });
  });

  it("同源 Origin 放行", async () => {
    const res = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { password: "wrong-password-000" },
      headers: { host: "localhost:3000", origin: "http://localhost:3000" }
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().statusCode).toBe(401);
  });

  it("带端口的同源 Origin 需要与 Host 完全一致", async () => {
    const mismatch = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { password: "wrong-password-000" },
      headers: { host: "localhost:3000", origin: "http://localhost:8080" }
    });
    expect(mismatch.statusCode).toBe(403);

    const matched = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { password: "wrong-password-000" },
      headers: { host: "localhost:8080", origin: "http://localhost:8080" }
    });
    expect(matched.statusCode).toBe(200);
  });

  it("只带 Referer 时同样校验来源", async () => {
    const bad = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { password: "wrong-password-000" },
      headers: { host: "localhost:3000", referer: "http://evil.example/page" }
    });
    expect(bad.statusCode).toBe(403);

    const good = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { password: "wrong-password-000" },
      headers: { host: "localhost:3000", referer: "http://localhost:3000/admin/login" }
    });
    expect(good.statusCode).toBe(200);
  });

  it("GET 等安全方法不校验来源", async () => {
    const res = await ctx.app.inject({
      method: "GET",
      url: "/api/tools",
      headers: { host: "localhost:3000", origin: "http://evil.example" }
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().success).toBe(true);
  });

  it("已登录的跨站写请求在认证之前就被拦下", async () => {
    const cookie = await login(ctx.app);
    const res = await ctx.app.inject({
      method: "POST",
      url: "/api/admin/tools",
      payload: toolPayload(),
      headers: { cookie, host: "localhost:3000", origin: "http://evil.example" }
    });
    expect(res.statusCode).toBe(403);
  });

  it("无 Origin/Referer 的非浏览器请求放行", async () => {
    const cookie = await login(ctx.app);
    const res = await ctx.app.inject({
      method: "POST",
      url: "/api/admin/tools",
      payload: toolPayload(),
      headers: { cookie }
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().success).toBe(true);
  });
});

describe("响应契约", () => {
  it("/healthz 返回裸 JSON", async () => {
    const res = await ctx.app.inject({ method: "GET", url: "/healthz" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ status: "ok" });
    expect(res.json().success).toBeUndefined();
  });

  it("未知 /api 路径返回 404 envelope", async () => {
    const res = await ctx.app.inject({ method: "GET", url: "/api/not-exists" });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toMatchObject({ success: false, data: null, statusCode: 404 });
  });

  it("非法 JSON 请求体返回 400 envelope", async () => {
    const res = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/login",
      headers: { "content-type": "application/json" },
      payload: "{bad json"
    });
    expect(res.statusCode).toBe(400);
    const body = res.json();
    expect(body.success).toBe(false);
    expect(body.statusCode).toBe(400);
  });

  it("安全响应头生效", async () => {
    const res = await ctx.app.inject({ method: "GET", url: "/healthz" });
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });
});
