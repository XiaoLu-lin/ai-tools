import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { adminInject, createTestContext, login, type TestContext } from "./helpers.js";

let ctx: TestContext;
let cookie: string;

beforeEach(async () => {
  ctx = await createTestContext();
  cookie = await login(ctx.app);
});

afterEach(async () => {
  await ctx.close();
});

function settingsPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    name: "我的导航站",
    subtitle: "精选工具与文章",
    iconUrl: "/uploads/2026/12/icon.png",
    hero: { titleTop: "发现好用的", titleBottom: "效率工具" },
    aboutContent: "# 关于\n\n这里是介绍。",
    footer: {
      description: "页脚描述",
      copyright: "© 2026 我的导航站",
      links: [
        { label: "GitHub", url: "https://github.com/example" },
        { label: "RSS", url: "https://example.com/rss.xml" }
      ]
    },
    ...overrides
  };
}

describe("站点设置", () => {
  it("公开接口返回默认设置", async () => {
    const res = await ctx.app.inject({ method: "GET", url: "/api/site-settings" });
    expect(res.statusCode).toBe(200);
    const settings = res.json().data;
    expect(settings.name).toBe("AI 工具导航");
    expect(settings.hero.titleTop).toBeTruthy();
    expect(settings.footer).toMatchObject({ links: [] });
    expect(settings.aboutContent).toContain("# 关于本站");
  });

  it("保存设置后公开接口与后台接口同步更新", async () => {
    const put = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/site-settings",
      payload: settingsPayload()
    });
    expect(put.json().success).toBe(true);
    const saved = put.json().data;
    expect(saved).toMatchObject({
      name: "我的导航站",
      subtitle: "精选工具与文章",
      hero: { titleTop: "发现好用的", titleBottom: "效率工具" },
      footer: { description: "页脚描述", copyright: "© 2026 我的导航站" }
    });
    expect(saved.footer.links).toEqual([
      { label: "GitHub", url: "https://github.com/example" },
      { label: "RSS", url: "https://example.com/rss.xml" }
    ]);

    const publicRes = (await ctx.app.inject({ method: "GET", url: "/api/site-settings" })).json();
    expect(publicRes.data.name).toBe("我的导航站");

    const adminRes = (await adminInject(ctx, cookie, { method: "GET", url: "/api/admin/site-settings" })).json();
    expect(adminRes.data).toEqual(publicRes.data);
  });

  it.each([
    [{ name: "" }, "站点名称"],
    [{ name: "x".repeat(41) }, "40"],
    [{ subtitle: "x".repeat(121) }, "120"],
    [{ iconUrl: "javascript:alert(1)" }, "图片地址"],
    [{ hero: { titleTop: "x".repeat(41), titleBottom: "" } }, "40"],
    [{ footer: { description: "", copyright: "", links: [{ label: "x", url: "javascript:alert(1)" }] } }, "http"],
    [{ footer: { description: "", copyright: "", links: [{ label: "", url: "https://example.com" }] } }, "链接名称"],
    [
      {
        footer: {
          description: "",
          copyright: "",
          links: Array.from({ length: 13 }, (_, i) => ({ label: `L${i}`, url: "https://example.com" }))
        }
      },
      "最多 12 条"
    ],
    [{ aboutContent: "x".repeat(50001) }, "50000"]
  ])("非法设置被拒绝：%j", async (overrides, expected) => {
    const res = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/site-settings",
      payload: settingsPayload(overrides)
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().success).toBe(false);
    expect(res.json().statusCode).toBe(400);
    expect(res.json().alertMsg).toContain(expected);
  });

  it("拒绝非 http(s) 的页脚链接与 data: 图片", async () => {
    for (const link of ["ftp://example.com", "data:text/html,<script>1</script>", "/relative"]) {
      const res = await adminInject(ctx, cookie, {
        method: "PUT",
        url: "/api/admin/site-settings",
        payload: settingsPayload({ footer: { description: "", copyright: "", links: [{ label: "L", url: link }] } })
      });
      expect(res.json().success, link).toBe(false);
    }
  });
});
