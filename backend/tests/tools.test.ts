import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { adminInject, createTestContext, login, toolPayload, type TestContext } from "./helpers.js";

let ctx: TestContext;
let cookie: string;

beforeEach(async () => {
  ctx = await createTestContext();
  cookie = await login(ctx.app);
});

afterEach(async () => {
  await ctx.close();
});

async function createTool(overrides: Record<string, unknown> = {}) {
  const res = await adminInject(ctx, cookie, {
    method: "POST",
    url: "/api/admin/tools",
    payload: toolPayload(overrides)
  });
  return { res, body: res.json() };
}

describe("工具管理（后台）", () => {
  it("创建工具并返回完整字段", async () => {
    const { res, body } = await createTool({
      name: "Fastify",
      description: "高性能 Node.js Web 框架",
      url: "https://fastify.dev",
      demoUrl: "https://demo.fastify.dev",
      category: "Backend",
      tags: ["node", "框架", "node"],
      githubLanguage: "TypeScript",
      githubLicense: "MIT",
      featured: true
    });
    expect(res.statusCode).toBe(200);
    expect(body.success).toBe(true);
    const tool = body.data.tool;
    expect(tool).toMatchObject({
      name: "Fastify",
      description: "高性能 Node.js Web 框架",
      url: "https://fastify.dev",
      demoUrl: "https://demo.fastify.dev",
      category: "Backend",
      tags: ["node", "框架"],
      githubLanguage: "TypeScript",
      githubLicense: "MIT",
      featured: true
    });
    expect(typeof tool.id).toBe("string");
    expect(tool.createdAt).toBe(tool.updatedAt);
  });

  it.each([
    [{ name: "" }, "请输入工具名称"],
    [{ name: "x".repeat(81) }, "80"],
    [{ description: "" }, "请输入工具简介"],
    [{ url: "ftp://example.com" }, "http"],
    [{ url: "javascript:alert(1)" }, "http"],
    [{ demoUrl: "javascript:alert(1)" }, "http"],
    [{ image: "javascript:alert(1)" }, "图片地址"],
    [{ image: "/uploads/../../etc/passwd" }, "图片地址"],
    [{ category: "NotExistCategory" }, "分类不存在"],
    [{ tags: ["a", "b", "c", "d", "e", "f", "g", "h", "i"] }, "最多 8 个"],
    [{ tags: ["x".repeat(25)] }, "24"],
    [{ tags: [""] }, "标签不能为空"],
    [{ content: 123 }, "必须为文本"],
    [{ content: "x".repeat(50001) }, "50000"]
  ])("非法入参被拒绝：%j", async (overrides, expected) => {
    const { body } = await createTool(overrides);
    expect(body.success).toBe(false);
    expect(body.statusCode).toBe(400);
    expect(body.alertMsg).toContain(expected);
  });

  it("未传 content 时默认为空字符串", async () => {
    const payload = toolPayload();
    delete (payload as Record<string, unknown>).content;
    const res = await adminInject(ctx, cookie, { method: "POST", url: "/api/admin/tools", payload });
    expect(res.json().data.tool.content).toBe("");
  });

  it("Markdown 详细介绍可创建与更新，详情返回正文、列表不返回", async () => {
    const markdown = "## 简介\n\n- 支持 **Markdown**\n- 支持列表\n\n```ts\nconsole.log('hi')\n```";
    const created = (await createTool({ name: "MdTool", content: markdown })).body.data.tool;
    expect(created.content).toBe(markdown);

    const list = await ctx.app.inject({ method: "GET", url: "/api/tools?q=MdTool" });
    expect(list.json().data.items[0].content).toBe("");

    const detail = await ctx.app.inject({ method: "GET", url: `/api/tools/${created.id}` });
    expect(detail.json().data.tool.content).toBe(markdown);

    const updated = await adminInject(ctx, cookie, {
      method: "PUT",
      url: `/api/admin/tools/${created.id}`,
      payload: toolPayload({ content: "# 更新后的介绍" })
    });
    expect(updated.json().data.tool.content).toBe("# 更新后的介绍");

    const detailAgain = await ctx.app.inject({ method: "GET", url: `/api/tools/${created.id}` });
    expect(detailAgain.json().data.tool.content).toBe("# 更新后的介绍");
    expect(detailAgain.json().data.related).toHaveLength(0);
  });

  it("允许站内上传地址与内置默认图标作为图片", async () => {
    const { body } = await createTool({ image: "/uploads/2026/12/abcdef0123456789.png" });
    expect(body.success).toBe(true);
    expect(body.data.tool.image).toBe("/uploads/2026/12/abcdef0123456789.png");

    const preset = await createTool({ image: "/defaults/tool-icons/ai-chat.svg" });
    expect(preset.body.success).toBe(true);
    expect(preset.body.data.tool.image).toBe("/defaults/tool-icons/ai-chat.svg");

    const badPreset = await createTool({ image: "/defaults/tool-icons/../secret.svg" });
    expect(badPreset.body.success).toBe(false);
    expect(badPreset.body.alertMsg).toContain("图片地址");
  });

  it("更新工具字段，updatedAt 变化", async () => {
    const created = (await createTool()).body.data.tool;
    ctx.clock.now += 1000;
    const res = await adminInject(ctx, cookie, {
      method: "PUT",
      url: `/api/admin/tools/${created.id}`,
      payload: toolPayload({ name: "更新后的名字", featured: true, description: "新简介" })
    });
    const body = res.json();
    expect(body.success).toBe(true);
    expect(body.data.tool.name).toBe("更新后的名字");
    expect(body.data.tool.featured).toBe(true);
    expect(body.data.tool.createdAt).toBe(created.createdAt);
    expect(body.data.tool.updatedAt).not.toBe(created.updatedAt);
  });

  it("更新/删除不存在的工具返回 404 业务错误", async () => {
    const update = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/tools/nope",
      payload: toolPayload()
    });
    expect(update.statusCode).toBe(200);
    expect(update.json()).toMatchObject({ success: false, statusCode: 404 });

    const remove = await adminInject(ctx, cookie, { method: "DELETE", url: "/api/admin/tools/nope" });
    expect(remove.json()).toMatchObject({ success: false, statusCode: 404 });
  });

  it("删除工具后公开详情 404", async () => {
    const created = (await createTool()).body.data.tool;
    const remove = await adminInject(ctx, cookie, { method: "DELETE", url: `/api/admin/tools/${created.id}` });
    expect(remove.json().success).toBe(true);

    const detail = await ctx.app.inject({ method: "GET", url: `/api/tools/${created.id}` });
    expect(detail.statusCode).toBe(200);
    expect(detail.json()).toMatchObject({ success: false, statusCode: 404 });
  });
});

describe("工具公开接口", () => {
  it("分页列表返回 items/total/page/limit/hasMore/stats", async () => {
    for (let i = 0; i < 5; i += 1) {
      ctx.clock.now += 10;
      await createTool({ name: `Tool ${i}` });
    }
    const res = await ctx.app.inject({ method: "GET", url: "/api/tools?page=1&limit=2" });
    const body = res.json();
    expect(body.success).toBe(true);
    expect(body.data.items).toHaveLength(2);
    expect(body.data.total).toBe(5);
    expect(body.data.page).toBe(1);
    expect(body.data.limit).toBe(2);
    expect(body.data.hasMore).toBe(true);
    expect(body.data.stats.tools).toBe(5);
    expect(body.data.stats.categories).toBe(1);
    // 默认按收录时间倒序
    expect(body.data.items[0].name).toBe("Tool 4");

    const page3 = await ctx.app.inject({ method: "GET", url: "/api/tools?page=3&limit=2" });
    expect(page3.json().data.items).toHaveLength(1);
    expect(page3.json().data.hasMore).toBe(false);
  });

  it("按分类、精选过滤", async () => {
    await createTool({ name: "A", category: "AI Tools", featured: true });
    await createTool({ name: "B", category: "Backend", featured: false });
    await createTool({ name: "C", category: "Backend", featured: true });

    const backend = await ctx.app.inject({ method: "GET", url: "/api/tools?category=Backend" });
    expect(backend.json().data.items.map((t: { name: string }) => t.name).sort()).toEqual(["B", "C"]);

    const featured = await ctx.app.inject({ method: "GET", url: "/api/tools?featured=1" });
    expect(featured.json().data.items.map((t: { name: string }) => t.name).sort()).toEqual(["A", "C"]);

    const nonFeatured = await ctx.app.inject({ method: "GET", url: "/api/tools?featured=0" });
    expect(nonFeatured.json().data.items.map((t: { name: string }) => t.name)).toEqual(["B"]);

    const nonFeaturedFalse = await ctx.app.inject({ method: "GET", url: "/api/tools?featured=false" });
    expect(nonFeaturedFalse.json().data.items.map((t: { name: string }) => t.name)).toEqual(["B"]);

    const featuredBlank = await ctx.app.inject({ method: "GET", url: "/api/tools?featured=" });
    expect(featuredBlank.json().data.total).toBe(3);

    const both = await ctx.app.inject({ method: "GET", url: "/api/tools?featured=1&category=AI%20Tools" });
    expect(both.json().data.items.map((t: { name: string }) => t.name)).toEqual(["A"]);
  });

  it("关键词搜索名称/简介/标签，并转义 LIKE 通配符", async () => {
    await createTool({ name: "Alpha 编辑器", description: "写代码", tags: ["editor"] });
    await createTool({ name: "Beta", description: "支持 100% 离线", tags: ["offline"] });
    await createTool({ name: "Gamma", description: "普通工具", tags: ["special"] });

    const byName = await ctx.app.inject({ method: "GET", url: "/api/tools?q=alpha" });
    expect(byName.json().data.items.map((t: { name: string }) => t.name)).toEqual(["Alpha 编辑器"]);

    const byDesc = await ctx.app.inject({ method: "GET", url: `/api/tools?q=${encodeURIComponent("离线")}` });
    expect(byDesc.json().data.items.map((t: { name: string }) => t.name)).toEqual(["Beta"]);

    const byTag = await ctx.app.inject({ method: "GET", url: "/api/tools?q=special" });
    expect(byTag.json().data.items.map((t: { name: string }) => t.name)).toEqual(["Gamma"]);

    const percent = await ctx.app.inject({ method: "GET", url: `/api/tools?q=${encodeURIComponent("%")}` });
    expect(percent.json().data.items.map((t: { name: string }) => t.name)).toEqual(["Beta"]);

    const underscore = await ctx.app.inject({ method: "GET", url: "/api/tools?q=_" });
    expect(underscore.json().data.items).toHaveLength(0);
  });

  it("按名称排序", async () => {
    await createTool({ name: "banana" });
    await createTool({ name: "Apple" });
    await createTool({ name: "cherry" });
    const res = await ctx.app.inject({ method: "GET", url: "/api/tools?sort=name" });
    expect(res.json().data.items.map((t: { name: string }) => t.name)).toEqual(["Apple", "banana", "cherry"]);
  });

  it("非法查询参数返回 400 业务错误", async () => {
    for (const query of ["limit=999", "limit=0", "page=0", "page=abc", "sort=hot", "featured=maybe"]) {
      const res = await ctx.app.inject({ method: "GET", url: `/api/tools?${query}` });
      expect(res.statusCode, query).toBe(200);
      expect(res.json().success, query).toBe(false);
      expect(res.json().statusCode, query).toBe(400);
    }
  });

  it("详情接口返回工具与同分类相关工具（最多 4 个）", async () => {
    const target = (await createTool({ name: "Target", category: "Backend" })).body.data.tool;
    for (let i = 0; i < 6; i += 1) {
      ctx.clock.now += 10;
      await createTool({ name: `Rel ${i}`, category: "Backend" });
    }
    await createTool({ name: "Other", category: "AI Tools" });

    const res = await ctx.app.inject({ method: "GET", url: `/api/tools/${target.id}` });
    const body = res.json();
    expect(body.success).toBe(true);
    expect(body.data.tool.id).toBe(target.id);
    expect(body.data.related).toHaveLength(4);
    expect(body.data.related.every((t: { category: string; id: string }) => t.category === "Backend" && t.id !== target.id)).toBe(true);
  });

  it("分类接口只返回未隐藏且有工具的分类，含中文名与默认图标", async () => {
    await createTool({ category: "AI Tools" });
    await createTool({ category: "Database" });

    const before = await ctx.app.inject({ method: "GET", url: "/api/categories" });
    const list = before.json().data;
    expect(list).toHaveLength(2);
    const ai = list.find((c: { slug: string }) => c.slug === "AI Tools");
    expect(ai).toMatchObject({ label: "AI 工具", icon: { type: "lucide", value: "bot" }, count: 1 });
    const db = list.find((c: { slug: string }) => c.slug === "Database");
    expect(db).toMatchObject({ label: "数据库", icon: { type: "lucide", value: "database" }, count: 1 });
  });
});
