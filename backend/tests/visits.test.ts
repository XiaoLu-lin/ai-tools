import { afterEach, describe, expect, it } from "vitest";
import { addDays, createVisitService, purgeExpiredVisits, rangeWindow } from "../src/modules/visits/service.js";
import { adminInject, createTestContext, login, type TestContext } from "./helpers.js";

const CHROME_MAC =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const SAFARI_IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const IPAD_SAFARI =
  "Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const WECHAT_ANDROID =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/116.0.0.0 Mobile Safari/537.36 XWEB/1160065 MMWEBSDK/20231202 MicroMessenger/8.0.47.2560(0x28002F35) WeChat/arm64";
const EDGE_WINDOWS =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0";
const GOOGLEBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const CURL = "curl/8.7.1";

const DEFAULT_VISITOR = "visitor-aaaa-1111-2222";

function visitPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    visitorId: DEFAULT_VISITOR,
    sessionId: "session-1111-2222",
    path: "/",
    title: "发现好用的 AI 工具",
    prevPath: "",
    referrer: "",
    language: "zh-CN",
    screen: "1440x900",
    timezone: "Asia/Shanghai",
    ...overrides
  };
}

const contexts: TestContext[] = [];

async function makeContext(overrides: Parameters<typeof createTestContext>[0] = {}): Promise<TestContext> {
  const ctx = await createTestContext(overrides);
  contexts.push(ctx);
  return ctx;
}

async function report(
  ctx: TestContext,
  payload: Record<string, unknown> = visitPayload(),
  headers: Record<string, string> = {}
) {
  const res = await ctx.app.inject({
    method: "POST",
    url: "/api/visits",
    payload,
    headers: { "user-agent": CHROME_MAC, ...headers }
  });
  return { res, body: res.json() };
}

async function getJson(ctx: TestContext, cookie: string, url: string) {
  const res = await adminInject(ctx, cookie, { method: "GET", url });
  return { res, body: res.json() };
}

interface VisitRow {
  id: number;
  visitor_id: string;
  session_id: string;
  visited_at: string;
  visit_date: string;
  path: string;
  title: string;
  referrer_host: string;
  referrer_path: string;
  source: string;
  ip: string;
  country: string;
  province: string;
  city: string;
  isp: string;
  device_type: string;
  browser: string;
  os: string;
  language: string;
  screen: string;
  timezone: string;
  user_agent: string;
  is_new_visitor: number;
  created_at: string;
}

function allVisits(ctx: TestContext): VisitRow[] {
  return ctx.db.prepare("SELECT * FROM visits ORDER BY id ASC").all() as VisitRow[];
}

afterEach(async () => {
  while (contexts.length) await contexts.pop()!.close();
});

describe("访问统计 · 埋点上报", () => {
  it("上报成功并记录完整字段（含 IP 归属地与 UA 解析）", async () => {
    const ctx = await makeContext({ trustProxy: true });
    const { res, body } = await report(ctx, visitPayload(), {
      "x-forwarded-for": "114.114.114.114",
      "user-agent": CHROME_MAC
    });
    expect(res.statusCode).toBe(200);
    expect(body).toMatchObject({ success: true, data: null, alertMsg: "", statusCode: 200 });

    const rows = allVisits(ctx);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      visitor_id: DEFAULT_VISITOR,
      session_id: "session-1111-2222",
      visit_date: "2027-01-15",
      path: "/",
      title: "发现好用的 AI 工具",
      source: "direct",
      ip: "114.114.114.114",
      country: "中国",
      province: "江苏省",
      city: "南京市",
      isp: "南京新锋信息",
      device_type: "desktop",
      browser: "Chrome",
      os: "macOS",
      language: "zh-CN",
      screen: "1440x900",
      timezone: "Asia/Shanghai",
      user_agent: CHROME_MAC,
      is_new_visitor: 1
    });
    expect(rows[0]!.visited_at).toBe("2027-01-15T08:00:00.000Z");
    expect(rows[0]!.created_at).toBe(rows[0]!.visited_at);
  });

  it("IPv6 归属地与内网 IP 空归属地", async () => {
    const ctx = await makeContext({ trustProxy: true });
    await report(ctx, visitPayload({ visitorId: "visitor-ipv6-1111-2222" }), {
      "x-forwarded-for": "240e:390:1:1::1"
    });
    await report(ctx, visitPayload({ visitorId: "visitor-lan-1111-2222" }), {
      "x-forwarded-for": "192.168.1.10"
    });
    const rows = allVisits(ctx);
    expect(rows[0]).toMatchObject({ ip: "240e:390:1:1::1", country: "中国", province: "上海市", city: "上海市", isp: "电信" });
    expect(rows[1]).toMatchObject({ ip: "192.168.1.10", country: "", province: "", city: "", isp: "" });
  });

  it("UA 解析：iPhone Safari、iPad、微信安卓、Edge", async () => {
    const ctx = await makeContext();
    await report(ctx, visitPayload({ visitorId: "visitor-ua-0001-2222" }), { "user-agent": SAFARI_IPHONE });
    await report(ctx, visitPayload({ visitorId: "visitor-ua-0002-2222" }), { "user-agent": IPAD_SAFARI });
    await report(ctx, visitPayload({ visitorId: "visitor-ua-0003-2222" }), { "user-agent": WECHAT_ANDROID });
    await report(ctx, visitPayload({ visitorId: "visitor-ua-0004-2222" }), { "user-agent": EDGE_WINDOWS });

    const summary = allVisits(ctx).map((row) => `${row.device_type}/${row.browser}/${row.os}`);
    expect(summary).toEqual([
      "mobile/Safari/iOS",
      "tablet/Safari/iOS",
      "mobile/微信/Android",
      "desktop/Edge/Windows"
    ]);
  });

  it("过滤机器人、空 UA、后台路径与接口路径，但仍返回成功", async () => {
    const ctx = await makeContext();
    for (const headers of [{ "user-agent": GOOGLEBOT }, { "user-agent": CURL }, { "user-agent": "" }]) {
      const { res, body } = await report(ctx, visitPayload(), headers);
      expect(res.statusCode).toBe(200);
      expect(body.success).toBe(true);
    }
    await report(ctx, visitPayload({ path: "/admin/visits" }));
    await report(ctx, visitPayload({ path: "/admin" }));
    await report(ctx, visitPayload({ path: "/api/healthz" }));
    expect(allVisits(ctx)).toHaveLength(0);
  });

  it("同一访客多次访问：每次一条流水，UV 去重，仅首次标记新访客", async () => {
    const ctx = await makeContext();
    const cookie = await login(ctx.app);

    await report(ctx, visitPayload());
    ctx.clock.now += 30;
    await report(ctx, visitPayload({ path: "/tools", title: "工具导航", prevPath: "/", sessionId: "session-1111-2222" }));
    ctx.clock.now += 30;
    await report(ctx, visitPayload({ path: "/about", title: "关于", prevPath: "/tools", sessionId: "session-3333-4444" }));

    const rows = allVisits(ctx);
    expect(rows).toHaveLength(3);
    expect(rows.map((row) => row.is_new_visitor)).toEqual([1, 0, 0]);
    expect(rows.map((row) => row.source)).toEqual(["direct", "internal", "internal"]);
    expect(rows[1]).toMatchObject({ referrer_host: "localhost", referrer_path: "/" });

    const { body } = await getJson(ctx, cookie, "/api/admin/visits/overview?range=today");
    expect(body.data).toMatchObject({
      range: "today",
      timezone: "Asia/Shanghai",
      today: "2027-01-15",
      trackingEnabled: true,
      retentionDays: 180,
      ipMode: "full",
      uv: 1,
      pv: 3,
      sessions: 2,
      newVisitors: 1,
      prev: { uv: 0, pv: 0, sessions: 0, newVisitors: 0 }
    });
    expect(body.data.daily).toEqual([
      { date: "2027-01-15", uv: 1, pv: 3, sessions: 2, newVisitors: 1 }
    ]);
  });

  it("来源归类：搜索引擎 / 社交 / 外部 / 站内同源 / 直接访问", async () => {
    const ctx = await makeContext();
    const cases: Array<[string, string, string]> = [
      ["https://www.baidu.com/s?wd=ai", "search", "baidu.com"],
      ["https://www.google.com.hk/", "search", "google.com.hk"],
      ["https://weibo.com/u/1", "social", "weibo.com"],
      ["https://www.zhihu.com/question/1", "social", "zhihu.com"],
      ["https://example.org/page?x=1", "external", "example.org"],
      ["http://localhost/tools", "internal", ""],
      ["not a url", "direct", ""],
      ["javascript:alert(1)", "direct", ""]
    ];
    for (let i = 0; i < cases.length; i++) {
      const [referrer] = cases[i]!;
      await report(ctx, visitPayload({ referrer, visitorId: `visitor-src-${String(i).padStart(4, "0")}` }));
    }
    const rows = allVisits(ctx);
    rows.forEach((row, index) => {
      const [, source, host] = cases[index]!;
      expect({ source: row.source, host: row.referrer_host }, `case ${index}`).toEqual({
        source,
        host
      });
    });
    expect(rows[4]).toMatchObject({ referrer_path: "/page?x=1" });
    expect(rows[0]!.referrer_path).toBe("/s?wd=ai");
  });

  it("同一 IP 每分钟上报超过阈值时被丢弃，窗口滑过后恢复", async () => {
    const ctx = await makeContext({ visitMaxPerMinute: 2 });
    await report(ctx, visitPayload({ path: "/" }));
    await report(ctx, visitPayload({ path: "/tools" }));
    const blocked = await report(ctx, visitPayload({ path: "/about" }));
    expect(blocked.body.success).toBe(true);
    expect(allVisits(ctx)).toHaveLength(2);

    ctx.clock.now += 61;
    await report(ctx, visitPayload({ path: "/about" }));
    expect(allVisits(ctx)).toHaveLength(3);
  });

  it("IP 存储模式：masked 脱敏、hash 摘要，归属地仍按完整 IP 解析", async () => {
    const masked = await makeContext({ trustProxy: true, visitIpMode: "masked" });
    await report(masked, visitPayload(), { "x-forwarded-for": "114.114.114.114" });
    expect(allVisits(masked)[0]).toMatchObject({
      ip: "114.114.114.0",
      city: "南京市",
      country: "中国"
    });

    const hashed = await makeContext({ trustProxy: true, visitIpMode: "hash" });
    await report(hashed, visitPayload(), { "x-forwarded-for": "114.114.114.114" });
    const ip = allVisits(hashed)[0]!.ip;
    expect(ip).toMatch(/^[0-9a-f]{16}$/);
    expect(ip).not.toContain("114.114");
    expect(allVisits(hashed)[0]).toMatchObject({ city: "南京市" });
  });

  it("关闭采集开关后不再写库", async () => {
    const ctx = await makeContext({ visitTrackingEnabled: false });
    const { body } = await report(ctx);
    expect(body.success).toBe(true);
    expect(allVisits(ctx)).toHaveLength(0);

    const cookie = await login(ctx.app);
    const { body: overview } = await getJson(ctx, cookie, "/api/admin/visits/overview?range=today");
    expect(overview.data.trackingEnabled).toBe(false);
    expect(overview.data.pv).toBe(0);
  });

  it("上报参数不合法返回业务失败", async () => {
    const ctx = await makeContext();
    const missing = await report(ctx, visitPayload({ visitorId: "short" }));
    expect(missing.res.statusCode).toBe(200);
    expect(missing.body).toMatchObject({ success: false, statusCode: 400 });
    const badScreen = await report(ctx, visitPayload({ screen: "abc" }));
    expect(badScreen.body).toMatchObject({ success: false, statusCode: 400 });
    expect(allVisits(ctx)).toHaveLength(0);
  });
});

describe("访问统计 · 管理端查询", () => {
  async function seedHistory(ctx: TestContext) {
    // 2027-01-15 当天
    await report(
      ctx,
      visitPayload({
        visitorId: "visitor-seed-0001-aaaa",
        path: "/",
        title: "首页",
        sessionId: "session-seed-0001"
      }),
      { "user-agent": CHROME_MAC }
    );
    ctx.clock.now += 60;
    await report(
      ctx,
      visitPayload({
        visitorId: "visitor-seed-0001-aaaa",
        path: "/tools",
        title: "工具导航",
        prevPath: "/",
        sessionId: "session-seed-0001"
      }),
      { "user-agent": CHROME_MAC }
    );
    ctx.clock.now += 60;
    await report(
      ctx,
      visitPayload({
        visitorId: "visitor-seed-0002-bbbb",
        path: "/tools",
        title: "工具导航",
        referrer: "https://www.baidu.com/s?wd=ai",
        sessionId: "session-seed-0002"
      }),
      { "user-agent": SAFARI_IPHONE }
    );
    // 2027-01-10（6 天前）
    ctx.clock.now -= 5 * 86400;
    await report(
      ctx,
      visitPayload({
        visitorId: "visitor-seed-0003-cccc",
        path: "/about",
        title: "关于",
        sessionId: "session-seed-0003"
      }),
      { "user-agent": WECHAT_ANDROID }
    );
    // 2026-12-31（15 天前）
    ctx.clock.now -= 10 * 86400;
    await report(
      ctx,
      visitPayload({
        visitorId: "visitor-seed-0004-dddd",
        path: "/",
        title: "首页",
        sessionId: "session-seed-0004"
      }),
      { "user-agent": CHROME_MAC }
    );
    ctx.clock.now = 1_800_000_000;
  }

  it("未登录访问管理接口返回 401，公开上报不要求登录", async () => {
    const ctx = await makeContext();
    for (const url of [
      "/api/admin/visits/overview",
      "/api/admin/visits/records",
      "/api/admin/visits/stats"
    ]) {
      const res = await ctx.app.inject({ method: "GET", url });
      expect(res.statusCode, url).toBe(401);
      expect(res.json().success).toBe(false);
    }
  });

  it("overview 支持 today / 7d / 30d 并计算环比与每日趋势", async () => {
    const ctx = await makeContext();
    const cookie = await login(ctx.app);
    await seedHistory(ctx);

    const today = await getJson(ctx, cookie, "/api/admin/visits/overview?range=today");
    expect(today.body.data).toMatchObject({
      range: "today",
      uv: 2,
      pv: 3,
      sessions: 2,
      newVisitors: 2,
      prev: { uv: 0, pv: 0, sessions: 0, newVisitors: 0 }
    });
    expect(today.body.data.daily).toHaveLength(1);

    const week = await getJson(ctx, cookie, "/api/admin/visits/overview?range=7d");
    expect(week.body.data).toMatchObject({
      range: "7d",
      uv: 3,
      pv: 4,
      sessions: 3,
      newVisitors: 3,
      prev: { uv: 0, pv: 0, sessions: 0, newVisitors: 0 }
    });
    expect(week.body.data.daily).toHaveLength(7);
    expect(week.body.data.daily.map((point: { date: string }) => point.date)).toEqual([
      "2027-01-09",
      "2027-01-10",
      "2027-01-11",
      "2027-01-12",
      "2027-01-13",
      "2027-01-14",
      "2027-01-15"
    ]);
    expect(week.body.data.daily[1]).toMatchObject({ date: "2027-01-10", pv: 1, uv: 1, newVisitors: 1 });
    expect(week.body.data.daily[6]).toMatchObject({ date: "2027-01-15", pv: 3, uv: 2, sessions: 2, newVisitors: 2 });

    const month = await getJson(ctx, cookie, "/api/admin/visits/overview?range=30d");
    expect(month.body.data).toMatchObject({ range: "30d", uv: 4, pv: 5, sessions: 4, newVisitors: 4 });
    expect(month.body.data.daily).toHaveLength(30);
  });

  it("records 流水按天分页，支持设备 / 来源 / 关键词筛选", async () => {
    const ctx = await makeContext({ trustProxy: true });
    const cookie = await login(ctx.app);
    await ctx.app.inject({
      method: "POST",
      url: "/api/visits",
      payload: visitPayload({ visitorId: "visitor-geo-0001-aaaa", path: "/", title: "首页" }),
      headers: { "user-agent": CHROME_MAC, "x-forwarded-for": "114.114.114.114" }
    });
    await seedHistory(ctx);

    const day = await getJson(ctx, cookie, "/api/admin/visits/records?date=2027-01-15&page=1&limit=20");
    expect(day.body.data.total).toBe(4);
    expect(day.body.data.summary).toEqual({ uv: 3, pv: 4, newVisitors: 3 });
    expect(day.body.data.items.map((item: { path: string }) => item.path)).toEqual([
      "/tools",
      "/tools",
      "/",
      "/"
    ]);
    const first = day.body.data.items[0];
    expect(first).toMatchObject({
      path: "/tools",
      title: "工具导航",
      source: "search",
      referrerHost: "baidu.com",
      deviceType: "mobile",
      browser: "Safari",
      os: "iOS",
      isNewVisitor: true
    });
    expect(first.visitorId).toBe("visitor-seed-0002-bbbb");
    expect(first.userAgent).toContain("iPhone");
    expect(first.screen).toBe("1440x900");

    const page2 = await getJson(ctx, cookie, "/api/admin/visits/records?date=2027-01-15&page=2&limit=3");
    expect(page2.body.data.total).toBe(4);
    expect(page2.body.data.items).toHaveLength(1);
    expect(page2.body.data.items[0].path).toBe("/");

    const mobile = await getJson(ctx, cookie, "/api/admin/visits/records?date=2027-01-15&device=mobile");
    expect(mobile.body.data.total).toBe(1);
    expect(mobile.body.data.items[0].browser).toBe("Safari");

    const internal = await getJson(ctx, cookie, "/api/admin/visits/records?date=2027-01-15&source=internal");
    expect(internal.body.data.total).toBe(1);
    expect(internal.body.data.items[0].path).toBe("/tools");

    const search = await getJson(ctx, cookie, "/api/admin/visits/records?q=" + encodeURIComponent("南京"));
    expect(search.body.data.total).toBe(1);
    expect(search.body.data.items[0]).toMatchObject({ city: "南京市", ip: "114.114.114.114" });

    const emptyDay = await getJson(ctx, cookie, "/api/admin/visits/records?date=2026-01-01");
    expect(emptyDay.body.data).toMatchObject({ total: 0, items: [], page: 1, limit: 20 });
  });

  it("records 参数校验：非法日期 / 范围 / 来源返回 400", async () => {
    const ctx = await makeContext();
    const cookie = await login(ctx.app);
    for (const url of [
      "/api/admin/visits/records?date=2026-13-40",
      "/api/admin/visits/records?date=abc",
      "/api/admin/visits/records?device=watch",
      "/api/admin/visits/records?source=unknown",
      "/api/admin/visits/overview?range=year",
      "/api/admin/visits/stats?range=year",
      "/api/admin/visits/records?limit=100"
    ]) {
      const { res, body } = await getJson(ctx, cookie, url);
      expect(res.statusCode, url).toBe(200);
      expect(body.success, url).toBe(false);
      expect(body.statusCode, url).toBe(400);
    }
  });

  it("stats 按范围聚合来源、热门页面、设备、浏览器与城市", async () => {
    const ctx = await makeContext({ trustProxy: true });
    const cookie = await login(ctx.app);
    const ipv4 = { "x-forwarded-for": "114.114.114.114" };
    await report(ctx, visitPayload({ visitorId: "visitor-stat-0001-aaaa", path: "/", title: "首页" }), {
      ...ipv4,
      "user-agent": CHROME_MAC
    });
    await report(
      ctx,
      visitPayload({
        visitorId: "visitor-stat-0001-aaaa",
        path: "/tools",
        title: "工具导航",
        prevPath: "/",
        sessionId: "session-stat-0001"
      }),
      { ...ipv4, "user-agent": CHROME_MAC }
    );
    await report(
      ctx,
      visitPayload({
        visitorId: "visitor-stat-0002-bbbb",
        path: "/tools",
        title: "工具导航",
        referrer: "https://www.baidu.com/s?wd=ai",
        sessionId: "session-stat-0002"
      }),
      { "x-forwarded-for": "223.5.5.5", "user-agent": SAFARI_IPHONE }
    );

    const { body } = await getJson(ctx, cookie, "/api/admin/visits/stats?range=today");
    expect(body.data.range).toBe("today");
    expect(body.data.sources).toEqual([
      { key: "direct", pv: 1, uv: 1 },
      { key: "internal", pv: 1, uv: 1 },
      { key: "search", pv: 1, uv: 1 }
    ]);
    expect(body.data.pages).toEqual([
      { key: "/tools", pv: 2, uv: 2 },
      { key: "/", pv: 1, uv: 1 }
    ]);
    expect(body.data.devices).toEqual([
      { key: "desktop", pv: 2, uv: 1 },
      { key: "mobile", pv: 1, uv: 1 }
    ]);
    expect(body.data.browsers).toEqual([
      { key: "Chrome", pv: 2, uv: 1 },
      { key: "Safari", pv: 1, uv: 1 }
    ]);
    expect(body.data.cities).toEqual([
      { key: "中国|江苏省|南京市", pv: 2, uv: 1 },
      { key: "中国|浙江省|杭州市", pv: 1, uv: 1 }
    ]);
  });

  it("时区边界：按配置时区划分 visit_date", async () => {
    const ctx = await makeContext({ statsTimezone: "America/Los_Angeles" });
    // 2027-01-16T03:00:00Z → 洛杉矶时间 2027-01-15 19:00
    ctx.clock.now = Math.floor(Date.parse("2027-01-16T03:00:00.000Z") / 1000);
    await report(ctx);
    expect(allVisits(ctx)[0]!.visit_date).toBe("2027-01-15");
  });
});

describe("访问统计 · 保留期清理", () => {
  it("purgeExpiredVisits 只删除超过保留期的流水；0 表示永久保留", async () => {
    const ctx = await makeContext({ visitRetentionDays: 7 });
    const nowMs = ctx.clock.now * 1000; // 2027-01-15
    await report(ctx);
    for (const days of [6, 7, 20]) {
      ctx.clock.now -= days * 86400;
      await report(ctx, visitPayload({ visitorId: `visitor-old-${String(days).padStart(4, "0")}-xxxx` }));
    }
    ctx.clock.now = nowMs / 1000;
    const service = createVisitService(ctx.config);

    // 保留今天在内最近 7 天：2027-01-09 ~ 2027-01-15，7 天前与 20 天前的被清理
    const removed = purgeExpiredVisits(ctx.db, ctx.config, service, nowMs);
    expect(removed).toBe(2);
    const dates = allVisits(ctx).map((row) => row.visit_date);
    expect(dates.sort()).toEqual(["2027-01-09", "2027-01-15"]);

    const forever = createVisitService({ ...ctx.config, visitRetentionDays: 0 });
    expect(purgeExpiredVisits(ctx.db, { ...ctx.config, visitRetentionDays: 0 }, forever, nowMs)).toBe(0);
    expect(allVisits(ctx)).toHaveLength(2);
  });
});
