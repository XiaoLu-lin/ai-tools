import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { adminInject, articlePayload, createTestContext, login, type TestContext } from "./helpers.js";

let ctx: TestContext;
let cookie: string;

beforeEach(async () => {
  ctx = await createTestContext();
  cookie = await login(ctx.app);
});

afterEach(async () => {
  await ctx.close();
});

async function createArticle(overrides: Record<string, unknown> = {}) {
  const res = await adminInject(ctx, cookie, {
    method: "POST",
    url: "/api/admin/articles",
    payload: articlePayload(overrides)
  });
  return res.json();
}

describe("文章管理", () => {
  it("创建草稿不出现在公开列表，发布后可见且不含正文", async () => {
    const draft = await createArticle({ title: "Draft Post", published: false });
    expect(draft.success).toBe(true);
    expect(draft.data.article.slug).toBe("draft-post");
    expect(draft.data.article.published).toBe(false);
    expect(draft.data.article.publishedAt).toBeNull();

    let list = (await ctx.app.inject({ method: "GET", url: "/api/articles" })).json();
    expect(list.data.total).toBe(0);

    ctx.clock.now += 5000;
    const put = await adminInject(ctx, cookie, {
      method: "PUT",
      url: `/api/admin/articles/${draft.data.article.id}`,
      payload: articlePayload({ title: "Draft Post", published: true, content: "SECRET BODY" })
    });
    expect(put.json().success).toBe(true);
    expect(put.json().data.article.publishedAt).not.toBeNull();

    list = (await ctx.app.inject({ method: "GET", url: "/api/articles" })).json();
    expect(list.data.total).toBe(1);
    expect(list.data.items[0].title).toBe("Draft Post");
    expect(list.data.items[0].content).toBeUndefined();

    const detail = (await ctx.app.inject({ method: "GET", url: "/api/articles/draft-post" })).json();
    expect(detail.data.article.content).toBe("SECRET BODY");
  });

  it("slug 规则：留空按标题生成，纯中文回落 post-随机", async () => {
    const english = await createArticle({ title: "Hello, Fastify 5 Guide!" });
    expect(english.data.article.slug).toBe("hello-fastify-5-guide");

    const chinese1 = await createArticle({ title: "一篇中文文章" });
    expect(chinese1.data.article.slug).toMatch(/^post-[0-9a-f]{8}$/);
    const chinese2 = await createArticle({ title: "一篇中文文章" });
    expect(chinese2.data.article.slug).toMatch(/^post-[0-9a-f]{8}$/);
    expect(chinese2.data.article.slug).not.toBe(chinese1.data.article.slug);
  });

  it("英文标题自动生成的 slug 冲突时追加随机后缀", async () => {
    const first = await createArticle({ title: "Same Title" });
    const second = await createArticle({ title: "Same Title" });
    expect(first.data.article.slug).toBe("same-title");
    expect(second.data.article.slug).toMatch(/^same-title-[0-9a-f]{6}$/);
  });

  it("显式 slug 冲突返回 409，非法 slug 返回 400", async () => {
    await createArticle({ title: "One", slug: "custom-slug" });
    const conflict = await createArticle({ title: "Two", slug: "custom-slug" });
    expect(conflict).toMatchObject({ success: false, statusCode: 409 });

    for (const slug of ["Bad_Slug", "中文-slug", "-leading", "trailing-", "a--b", "UPPER"]) {
      const res = await createArticle({ title: "X", slug });
      expect(res.success, slug).toBe(false);
      expect(res.statusCode, slug).toBe(400);
    }
  });

  it("发布状态流转不覆盖首次发布时间", async () => {
    const created = await createArticle({ title: "Lifecycle", published: false });
    const id = created.data.article.id;

    ctx.clock.now += 1000;
    const published = (
      await adminInject(ctx, cookie, {
        method: "PUT",
        url: `/api/admin/articles/${id}`,
        payload: articlePayload({ title: "Lifecycle", published: true })
      })
    ).json().data.article;
    const firstPublishedAt = published.publishedAt;
    expect(firstPublishedAt).not.toBeNull();

    ctx.clock.now += 1000;
    const unpublished = (
      await adminInject(ctx, cookie, {
        method: "PUT",
        url: `/api/admin/articles/${id}`,
        payload: articlePayload({ title: "Lifecycle", published: false })
      })
    ).json().data.article;
    expect(unpublished.published).toBe(false);
    expect(unpublished.publishedAt).toBe(firstPublishedAt);

    ctx.clock.now += 1000;
    const republished = (
      await adminInject(ctx, cookie, {
        method: "PUT",
        url: `/api/admin/articles/${id}`,
        payload: articlePayload({ title: "Lifecycle", published: true })
      })
    ).json().data.article;
    expect(republished.publishedAt).toBe(firstPublishedAt);
  });

  it("编辑时留空 slug 保留原值，显式修改则校验唯一性", async () => {
    const a = (await createArticle({ title: "Alpha", slug: "alpha" })).data.article;
    await createArticle({ title: "Beta", slug: "beta" });

    const keep = (
      await adminInject(ctx, cookie, {
        method: "PUT",
        url: `/api/admin/articles/${a.id}`,
        payload: articlePayload({ title: "Alpha 2", slug: "" })
      })
    ).json().data.article;
    expect(keep.slug).toBe("alpha");

    const clash = (
      await adminInject(ctx, cookie, {
        method: "PUT",
        url: `/api/admin/articles/${a.id}`,
        payload: articlePayload({ title: "Alpha 2", slug: "beta" })
      })
    ).json();
    expect(clash).toMatchObject({ success: false, statusCode: 409 });

    const renamed = (
      await adminInject(ctx, cookie, {
        method: "PUT",
        url: `/api/admin/articles/${a.id}`,
        payload: articlePayload({ title: "Alpha 2", slug: "alpha-two" })
      })
    ).json().data.article;
    expect(renamed.slug).toBe("alpha-two");
    const oldDetail = (await ctx.app.inject({ method: "GET", url: "/api/articles/alpha" })).json();
    expect(oldDetail.statusCode).toBe(404);
  });

  it("入参校验", async () => {
    expect((await createArticle({ title: "" })).alertMsg).toContain("标题");
    expect((await createArticle({ content: "" })).alertMsg).toContain("正文");
    expect((await createArticle({ summary: "x".repeat(301) })).statusCode).toBe(400);
    expect((await createArticle({ coverImage: "javascript:alert(1)" })).statusCode).toBe(400);
    expect((await createArticle({ tags: new Array(9).fill("t") })).alertMsg).toContain("最多 8 个");
  });

  it("后台列表支持状态、关键词、分类过滤与分页", async () => {
    await createArticle({ title: "Published One", published: true, category: "教程" });
    await createArticle({ title: "Published Two", published: true, category: "评测" });
    await createArticle({ title: "Draft One", published: false, category: "教程" });

    const drafts = (
      await adminInject(ctx, cookie, { method: "GET", url: "/api/admin/articles?status=draft" })
    ).json();
    expect(drafts.data.total).toBe(1);
    expect(drafts.data.items[0].title).toBe("Draft One");
    expect(drafts.data.items[0].content).toBeUndefined();

    const published = (
      await adminInject(ctx, cookie, { method: "GET", url: "/api/admin/articles?status=published&category=%E6%95%99%E7%A8%8B" })
    ).json();
    expect(published.data.total).toBe(1);
    expect(published.data.items[0].slug).toBe("published-one");

    const search = (
      await adminInject(ctx, cookie, { method: "GET", url: "/api/admin/articles?q=draft" })
    ).json();
    expect(search.data.total).toBe(1);

    const paged = (
      await adminInject(ctx, cookie, { method: "GET", url: "/api/admin/articles?limit=2&page=2" })
    ).json();
    expect(paged.data.items).toHaveLength(1);
    expect(paged.data.hasMore).toBe(false);
  });

  it("后台详情、删除与 404", async () => {
    const created = (await createArticle({ title: "To Delete" })).data.article;
    const detail = (
      await adminInject(ctx, cookie, { method: "GET", url: `/api/admin/articles/${created.id}` })
    ).json();
    expect(detail.data.article.content).toContain("正文");

    const missing = await adminInject(ctx, cookie, { method: "GET", url: "/api/admin/articles/nope" });
    expect(missing.json()).toMatchObject({ success: false, statusCode: 404 });

    const removed = await adminInject(ctx, cookie, { method: "DELETE", url: `/api/admin/articles/${created.id}` });
    expect(removed.json().success).toBe(true);

    const again = await adminInject(ctx, cookie, { method: "DELETE", url: `/api/admin/articles/${created.id}` });
    expect(again.json().statusCode).toBe(404);

    const publicDetail = (await ctx.app.inject({ method: "GET", url: "/api/articles/to-delete" })).json();
    expect(publicDetail.statusCode).toBe(404);
  });
});

describe("文章公开接口与搜索", () => {
  it("短词（<3 字符）走 LIKE 回退，长词走 FTS trigram", async () => {
    await createArticle({ title: "TypeScript 入门指南", content: "介绍 TypeScript 的基础类型", tags: ["ts"] });
    await createArticle({ title: "数据库设计", content: "关系型数据库的范式与索引", tags: ["db"] });
    await createArticle({ title: "前端性能优化", content: "减少重排与重绘", category: "性能" });

    const shortChinese = (await ctx.app.inject({ method: "GET", url: `/api/articles?q=${encodeURIComponent("数据")}` })).json();
    expect(shortChinese.data.items.map((a: { title: string }) => a.title)).toEqual(["数据库设计"]);

    const longChinese = (await ctx.app.inject({ method: "GET", url: `/api/articles?q=${encodeURIComponent("数据库")}` })).json();
    expect(longChinese.data.items.map((a: { title: string }) => a.title)).toEqual(["数据库设计"]);

    const english = (await ctx.app.inject({ method: "GET", url: "/api/articles?q=typescript" })).json();
    expect(english.data.items.map((a: { title: string }) => a.title)).toEqual(["TypeScript 入门指南"]);

    const multi = (await ctx.app.inject({ method: "GET", url: `/api/articles?q=${encodeURIComponent("前端 优化")}` })).json();
    expect(multi.data.items.map((a: { title: string }) => a.title)).toEqual(["前端性能优化"]);

    const none = (await ctx.app.inject({ method: "GET", url: "/api/articles?q=不存在的关键词组合" })).json();
    expect(none.data.total).toBe(0);
  });

  it("更新与删除后 FTS 索引同步", async () => {
    const created = (await createArticle({ title: "Old Keyword Alpha", content: "最初内容" })).data.article;
    expect(
      (await ctx.app.inject({ method: "GET", url: "/api/articles?q=alpha" })).json().data.total
    ).toBe(1);

    await adminInject(ctx, cookie, {
      method: "PUT",
      url: `/api/admin/articles/${created.id}`,
      payload: articlePayload({ title: "New Keyword Omega", content: "更新后的内容" })
    });
    expect(
      (await ctx.app.inject({ method: "GET", url: "/api/articles?q=omega" })).json().data.total
    ).toBe(1);
    expect(
      (await ctx.app.inject({ method: "GET", url: "/api/articles?q=alpha" })).json().data.total
    ).toBe(0);

    await adminInject(ctx, cookie, { method: "DELETE", url: `/api/admin/articles/${created.id}` });
    expect(
      (await ctx.app.inject({ method: "GET", url: "/api/articles?q=omega" })).json().data.total
    ).toBe(0);
  });

  it("LIKE 回退转义通配符并按分类/标签过滤", async () => {
    await createArticle({ title: "100% 免费工具", content: "内容", category: "评测", tags: ["免费", "工具"] });
    await createArticle({ title: "付费工具推荐", content: "内容", category: "评测", tags: ["付费"] });
    await createArticle({ title: "笔记应用", content: "内容", category: "教程", tags: ["工具"] });

    const percent = (await ctx.app.inject({ method: "GET", url: `/api/articles?q=${encodeURIComponent("%")}` })).json();
    expect(percent.data.total).toBe(1);
    expect(percent.data.items[0].title).toBe("100% 免费工具");

    const byCategory = (await ctx.app.inject({ method: "GET", url: `/api/articles?category=${encodeURIComponent("评测")}` })).json();
    expect(byCategory.data.total).toBe(2);

    const byTag = (await ctx.app.inject({ method: "GET", url: `/api/articles?tag=${encodeURIComponent("工具")}` })).json();
    expect(byTag.data.total).toBe(2);

    const combined = (
      await ctx.app.inject({ method: "GET", url: `/api/articles?category=${encodeURIComponent("评测")}&tag=${encodeURIComponent("工具")}` })
    ).json();
    expect(combined.data.total).toBe(1);
    expect(combined.data.items[0].title).toBe("100% 免费工具");
  });

  it("列表返回分类计数并按发布时间倒序", async () => {
    ctx.clock.now += 1000;
    await createArticle({ title: "First Article", category: "教程" });
    ctx.clock.now += 1000;
    await createArticle({ title: "Second Article", category: "教程" });
    ctx.clock.now += 1000;
    await createArticle({ title: "Third Article", category: "评测" });
    await createArticle({ title: "Draft Article", category: "评测", published: false });

    const res = (await ctx.app.inject({ method: "GET", url: "/api/articles?limit=2" })).json();
    expect(res.data.items.map((a: { title: string }) => a.title)).toEqual(["Third Article", "Second Article"]);
    expect(res.data.total).toBe(3);
    expect(res.data.hasMore).toBe(true);
    expect(res.data.categories).toEqual([
      { category: "教程", count: 2 },
      { category: "评测", count: 1 }
    ]);
  });

  it("详情接口返回上一篇/下一篇，草稿与不存在返回 404", async () => {
    ctx.clock.now += 1000;
    await createArticle({ title: "A", slug: "a" });
    ctx.clock.now += 1000;
    await createArticle({ title: "B", slug: "b" });
    ctx.clock.now += 1000;
    await createArticle({ title: "C", slug: "c" });
    await createArticle({ title: "D", slug: "d", published: false });

    const b = (await ctx.app.inject({ method: "GET", url: "/api/articles/b" })).json();
    expect(b.data.prev).toEqual({ slug: "c", title: "C" });
    expect(b.data.next).toEqual({ slug: "a", title: "A" });

    const c = (await ctx.app.inject({ method: "GET", url: "/api/articles/c" })).json();
    expect(c.data.prev).toBeNull();
    expect(c.data.next).toEqual({ slug: "b", title: "B" });

    const a = (await ctx.app.inject({ method: "GET", url: "/api/articles/a" })).json();
    expect(a.data.prev).toEqual({ slug: "b", title: "B" });
    expect(a.data.next).toBeNull();

    const draft = (await ctx.app.inject({ method: "GET", url: "/api/articles/d" })).json();
    expect(draft).toMatchObject({ success: false, statusCode: 404 });

    const missing = (await ctx.app.inject({ method: "GET", url: "/api/articles/zzz" })).json();
    expect(missing.statusCode).toBe(404);
  });
});
