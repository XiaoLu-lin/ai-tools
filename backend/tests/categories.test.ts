import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BUILTIN_CATEGORIES } from "../src/shared/categories.js";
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

async function getAdminCategories() {
  const res = await adminInject(ctx, cookie, { method: "GET", url: "/api/admin/categories" });
  return res.json().data.items as Record<string, unknown>[];
}

interface DraftItem {
  slug: string;
  label: string;
  icon: { type: string; value: string };
  hidden: boolean;
}

function toPutItems(items: Record<string, unknown>[]): DraftItem[] {
  return items.map((item) => ({
    slug: item.slug as string,
    label: (item.labelOverride as string) || (item.builtinLabel as string),
    icon:
      item.iconType === "default"
        ? { type: "default", value: "" }
        : { type: item.iconType as string, value: item.iconValue as string },
    hidden: Boolean(item.hidden)
  }));
}

describe("分类管理", () => {
  it("默认返回 42 个内置分类，带中文名与默认图标", async () => {
    const items = await getAdminCategories();
    expect(items).toHaveLength(BUILTIN_CATEGORIES.length);
    expect(items).toHaveLength(42);
    const ai = items.find((item) => item.slug === "AI Tools")!;
    expect(ai).toMatchObject({
      label: "AI 工具",
      labelOverride: "",
      builtinLabel: "AI 工具",
      defaultIcon: "bot",
      iconType: "default",
      iconValue: "",
      hidden: false,
      isCustom: false,
      count: 0
    });
  });

  it("修改名称、图标、隐藏与排序后生效", async () => {
    const items = toPutItems(await getAdminCategories());
    const ai = items.find((item) => item.slug === "AI Tools")!;
    ai.label = "AI 好工具";
    ai.icon = { type: "lucide", value: "sparkles" };
    const db = items.find((item) => item.slug === "Database")!;
    db.hidden = true;
    // 把 AI Tools 挪到最前
    const order = ["AI Tools", ...items.map((item) => item.slug).filter((slug) => slug !== "AI Tools")];

    const res = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/categories",
      payload: { items, order }
    });
    expect(res.json().success).toBe(true);
    const updated = res.json().data.items as Record<string, unknown>[];
    expect(updated[0]).toMatchObject({
      slug: "AI Tools",
      label: "AI 好工具",
      labelOverride: "AI 好工具",
      iconType: "lucide",
      iconValue: "sparkles",
      sort: 0
    });
    const database = updated.find((item) => item.slug === "Database")!;
    expect(database.hidden).toBe(true);
  });

  it("自定义名称与内置默认一致时视为未覆盖", async () => {
    const items = toPutItems(await getAdminCategories());
    const ai = items.find((item) => item.slug === "AI Tools")!;
    ai.label = "AI 工具";
    const res = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/categories",
      payload: { items, order: items.map((item) => item.slug) }
    });
    const updated = res.json().data.items as Record<string, unknown>[];
    const ai2 = updated.find((item) => item.slug === "AI Tools")!;
    expect(ai2.labelOverride).toBe("");
    expect(ai2.label).toBe("AI 工具");
  });

  it("新增与删除自定义分类", async () => {
    const items = toPutItems(await getAdminCategories());
    const res = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/categories",
      payload: {
        items,
        order: [...items.map((item) => item.slug), "My Category"],
        add: [{ slug: "My Category", label: "我的分类" }],
        remove: []
      }
    });
    expect(res.json().success).toBe(true);
    const added = (res.json().data.items as Record<string, unknown>[]).find((i) => i.slug === "My Category")!;
    expect(added).toMatchObject({ label: "我的分类", isCustom: true, hidden: false, iconType: "default", sort: 42 });

    // 给它配上工具后出现在前台分类列表
    await adminInject(ctx, cookie, {
      method: "POST",
      url: "/api/admin/tools",
      payload: toolPayload({ name: "自定义分类工具", category: "My Category" })
    });
    const publicList = (await ctx.app.inject({ method: "GET", url: "/api/categories" })).json().data;
    expect(publicList).toEqual([
      { slug: "My Category", label: "我的分类", icon: { type: "lucide", value: "tags" }, count: 1 }
    ]);

    // 仍有工具时不能删除
    const blocked = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/categories",
      payload: { items: [], order: [], add: [], remove: ["My Category"] }
    });
    expect(blocked.json()).toMatchObject({ success: false, statusCode: 409 });

    // 删除工具后可删除分类
    const tools = (await adminInject(ctx, cookie, { method: "GET", url: "/api/admin/tools" })).json().data.items;
    await adminInject(ctx, cookie, { method: "DELETE", url: `/api/admin/tools/${tools[0].id}` });
    const removed = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/categories",
      payload: { items: [], order: [], add: [], remove: ["My Category"] }
    });
    expect(removed.json().success).toBe(true);
    expect((removed.json().data.items as { slug: string }[]).some((i) => i.slug === "My Category")).toBe(false);
  });

  it("新增分类的 slug 冲突或非法时被拒绝", async () => {
    const dupBuiltin = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/categories",
      payload: { items: [], order: [], add: [{ slug: "Email", label: "重复" }], remove: [] }
    });
    expect(dupBuiltin.json()).toMatchObject({ success: false, statusCode: 409 });

    const invalid = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/categories",
      payload: { items: [], order: [], add: [{ slug: "1bad slug!", label: "非法" }], remove: [] }
    });
    expect(invalid.json()).toMatchObject({ success: false, statusCode: 400 });

    const emptyLabel = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/categories",
      payload: { items: [], order: [], add: [{ slug: "Good", label: "" }], remove: [] }
    });
    expect(emptyLabel.json().statusCode).toBe(400);
  });

  it("内置分类不允许通过 remove 删除", async () => {
    const res = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/categories",
      payload: { items: [], order: [], add: [], remove: ["Email"] }
    });
    expect(res.json().success).toBe(true);
    expect((res.json().data.items as { slug: string }[]).some((item) => item.slug === "Email")).toBe(true);
  });

  it("图标校验：lucide 白名单、图片地址、SVG 净化", async () => {
    const base = toPutItems(await getAdminCategories());

    const badLucide = base.map((item) => (item.slug === "AI Tools" ? { ...item, icon: { type: "lucide", value: "not-an-icon" } } : item));
    const badLucideRes = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/categories",
      payload: { items: badLucide, order: [], add: [], remove: [] }
    });
    expect(badLucideRes.json()).toMatchObject({ success: false, statusCode: 400 });

    const badImage = base.map((item) => (item.slug === "AI Tools" ? { ...item, icon: { type: "image", value: "javascript:alert(1)" } } : item));
    const badImageRes = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/categories",
      payload: { items: badImage, order: [], add: [], remove: [] }
    });
    expect(badImageRes.json().statusCode).toBe(400);

    const goodImage = base.map((item) =>
      item.slug === "AI Tools" ? { ...item, icon: { type: "image", value: "/uploads/2026/12/abc.png" } } : item
    );
    const goodImageRes = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/categories",
      payload: { items: goodImage, order: [], add: [], remove: [] }
    });
    const aiAfterImage = (goodImageRes.json().data.items as Record<string, unknown>[]).find((i) => i.slug === "AI Tools")!;
    expect(aiAfterImage).toMatchObject({ iconType: "image", iconValue: "/uploads/2026/12/abc.png" });

    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" onload="alert(1)"><path d="M12 2L2 22h20z" fill="#ff0000" onclick="x()"/><script>alert(1)</script></svg>';
    const badSvg = base.map((item) => (item.slug === "AI Tools" ? { ...item, icon: { type: "svg", value: svg } } : item));
    const badSvgRes = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/categories",
      payload: { items: badSvg, order: [], add: [], remove: [] }
    });
    expect(badSvgRes.json()).toMatchObject({ success: false, statusCode: 400 });

    const cleanSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" onload="alert(1)"><path d="M12 2L2 22h20z" fill="#ff0000" onclick="x()"/></svg>';
    const goodSvg = base.map((item) => (item.slug === "AI Tools" ? { ...item, icon: { type: "svg", value: cleanSvg } } : item));
    const goodSvgRes = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/categories",
      payload: { items: goodSvg, order: [], add: [], remove: [] }
    });
    const aiAfterSvg = (goodSvgRes.json().data.items as Record<string, unknown>[]).find((i) => i.slug === "AI Tools")!;
    expect(aiAfterSvg.iconType).toBe("svg");
    expect(aiAfterSvg.iconValue).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2L2 22h20z" fill="#ff0000"/></svg>'
    );
    expect(String(aiAfterSvg.iconValue)).not.toContain("onload");
    expect(String(aiAfterSvg.iconValue)).not.toContain("onclick");
  });

  it("前台分类：隐藏分类、自定义图标与名称覆盖", async () => {
    await adminInject(ctx, cookie, {
      method: "POST",
      url: "/api/admin/tools",
      payload: toolPayload({ name: "T1", category: "AI Tools" })
    });
    await adminInject(ctx, cookie, {
      method: "POST",
      url: "/api/admin/tools",
      payload: toolPayload({ name: "T2", category: "Backend" })
    });

    const items = toPutItems(await getAdminCategories());
    const ai = items.find((item) => item.slug === "AI Tools")!;
    ai.label = "AI 工具集";
    ai.icon = { type: "lucide", value: "sparkles" };
    ai.hidden = true;
    const res = await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/categories",
      payload: { items, order: [], add: [], remove: [] }
    });
    expect(res.json().success).toBe(true);

    const publicList = (await ctx.app.inject({ method: "GET", url: "/api/categories" })).json().data;
    expect(publicList).toEqual([{ slug: "Backend", label: "后端", icon: { type: "lucide", value: "server" }, count: 1 }]);

    // 取消隐藏后前台出现覆盖后的名称与图标
    ai.hidden = false;
    await adminInject(ctx, cookie, {
      method: "PUT",
      url: "/api/admin/categories",
      payload: { items, order: [], add: [], remove: [] }
    });
    const afterUnhide = (await ctx.app.inject({ method: "GET", url: "/api/categories" })).json().data;
    expect(afterUnhide.find((c: { slug: string }) => c.slug === "AI Tools")).toMatchObject({
      label: "AI 工具集",
      icon: { type: "lucide", value: "sparkles" }
    });
  });
});
