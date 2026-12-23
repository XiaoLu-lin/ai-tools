import { describe, expect, it } from "vitest";
import { migrate, listMigrationFiles } from "../src/db/migrate.js";
import { openDatabase } from "../src/db/open.js";
import { seed } from "../src/db/seed.js";
import { BUILTIN_CATEGORIES } from "../src/shared/categories.js";
import { getSiteSettings } from "../src/modules/settings/routes.js";
import { CATEGORY_ICON_NAME_SET } from "../src/shared/icons.js";

describe("数据库迁移与种子", () => {
  it("迁移按编号执行且可重复运行", () => {
    const files = listMigrationFiles();
    expect(files.map((f) => f.version)).toEqual([1, 2, 3, 4]);

    const db = openDatabase(":memory:");
    expect(migrate(db)).toEqual([1, 2, 3, 4]);
    expect(migrate(db)).toEqual([]);

    const tables = (
      db.prepare("SELECT name FROM sqlite_master WHERE type IN ('table') AND name NOT LIKE 'sqlite_%'").all() as { name: string }[]
    ).map((row) => row.name);
    for (const table of ["tools", "articles", "categories", "app_settings", "admin_sessions", "admin_login_attempts", "articles_fts", "visits"]) {
      expect(tables, table).toContain(table);
    }
    db.close();
  });

  it("种子写入默认设置与全部内置分类，且不覆盖已有改动", () => {
    const db = openDatabase(":memory:");
    migrate(db);
    seed(db);
    seed(db);

    const count = (db.prepare("SELECT COUNT(*) AS c FROM categories").get() as { c: number }).c;
    expect(count).toBe(BUILTIN_CATEGORIES.length);
    expect(getSiteSettings(db).name).toBe("AI 工具导航");

    db.prepare("UPDATE categories SET label = '自定义名', hidden = 1 WHERE slug = 'Email'").run();
    seed(db);
    const email = db.prepare("SELECT label, hidden FROM categories WHERE slug = 'Email'").get() as { label: string; hidden: number };
    expect(email).toEqual({ label: "自定义名", hidden: 1 });
    db.close();
  });

  it("内置分类的 slug 不重复，默认图标都在 Lucide 白名单内", () => {
    const slugs = new Set(BUILTIN_CATEGORIES.map((c) => c.slug));
    expect(slugs.size).toBe(BUILTIN_CATEGORIES.length);
    for (const category of BUILTIN_CATEGORIES) {
      expect(CATEGORY_ICON_NAME_SET.has(category.icon), `${category.slug} -> ${category.icon}`).toBe(true);
      expect(category.label.length).toBeGreaterThan(0);
    }
  });
});
