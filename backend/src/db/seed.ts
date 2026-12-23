import type { DB } from "./client.js";
import { BUILTIN_CATEGORIES } from "../shared/categories.js";
import { createDefaultSiteSettings } from "../shared/defaults.js";
import { nowIso } from "../shared/time.js";

export const SITE_SETTINGS_KEY = "site_settings";

/** 初始化基础数据：默认站点设置 + 内置分类（只补缺，不覆盖管理员改动）。 */
export function seed(db: DB): void {
  const now = nowIso();

  const hasSettings = db.prepare("SELECT 1 FROM app_settings WHERE key = ?").get(SITE_SETTINGS_KEY);
  if (!hasSettings) {
    db.prepare("INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)").run(
      SITE_SETTINGS_KEY,
      JSON.stringify(createDefaultSiteSettings()),
      now
    );
  }

  const insertCategory = db.prepare(
    `INSERT OR IGNORE INTO categories (slug, label, icon_type, icon_value, sort, hidden, is_custom, created_at, updated_at)
     VALUES (?, '', 'default', '', ?, 0, 0, ?, ?)`
  );
  const maxSortRow = db.prepare("SELECT COALESCE(MAX(sort), -1) AS maxSort FROM categories").get() as {
    maxSort: number;
  };
  let nextSort = maxSortRow.maxSort + 1;

  const run = db.transaction(() => {
    for (const category of BUILTIN_CATEGORIES) {
      const exists = db.prepare("SELECT 1 FROM categories WHERE slug = ?").get(category.slug);
      if (exists) continue;
      insertCategory.run(category.slug, nextSort, now, now);
      nextSort += 1;
    }
  });
  run();
}
