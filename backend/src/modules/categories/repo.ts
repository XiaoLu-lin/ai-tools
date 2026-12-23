import type { DB } from "../../db/client.js";

export interface CategoryRow {
  slug: string;
  label: string;
  icon_type: "default" | "lucide" | "image" | "svg";
  icon_value: string;
  sort: number;
  hidden: number;
  is_custom: number;
  created_at: string;
  updated_at: string;
}

export function listCategoryRows(db: DB): CategoryRow[] {
  return db.prepare("SELECT * FROM categories ORDER BY sort ASC, slug ASC").all() as CategoryRow[];
}

export function getCategoryRow(db: DB, slug: string): CategoryRow | null {
  const row = db.prepare("SELECT * FROM categories WHERE slug = ?").get(slug) as CategoryRow | undefined;
  return row ?? null;
}

export function categoryExists(db: DB, slug: string): boolean {
  return Boolean(db.prepare("SELECT 1 FROM categories WHERE slug = ?").get(slug));
}

export function getCategoryToolCounts(db: DB): Map<string, number> {
  const rows = db
    .prepare("SELECT category AS slug, COUNT(*) AS count FROM tools GROUP BY category")
    .all() as { slug: string; count: number }[];
  return new Map(rows.map((row) => [row.slug, row.count]));
}

export function countToolsInCategory(db: DB, slug: string): number {
  return (db.prepare("SELECT COUNT(*) AS count FROM tools WHERE category = ?").get(slug) as { count: number })
    .count;
}

export interface CategoryRowInput {
  slug: string;
  label: string;
  icon_type: CategoryRow["icon_type"];
  icon_value: string;
  sort: number;
  hidden: number;
  is_custom: number;
  created_at: string;
  updated_at: string;
}

export function insertCategoryRow(db: DB, row: CategoryRowInput): void {
  db.prepare(
    `INSERT INTO categories (slug, label, icon_type, icon_value, sort, hidden, is_custom, created_at, updated_at)
     VALUES (@slug, @label, @icon_type, @icon_value, @sort, @hidden, @is_custom, @created_at, @updated_at)`
  ).run(row);
}

export interface CategoryRowPatch {
  label: string;
  icon_type: CategoryRow["icon_type"];
  icon_value: string;
  hidden: number;
  updated_at: string;
}

export function updateCategoryRow(db: DB, slug: string, patch: CategoryRowPatch): void {
  db.prepare(
    `UPDATE categories SET label = @label, icon_type = @icon_type, icon_value = @icon_value, hidden = @hidden, updated_at = @updated_at
     WHERE slug = @slug`
  ).run({ ...patch, slug });
}

export function setCategorySort(db: DB, slug: string, sort: number, updatedAt: string): void {
  db.prepare("UPDATE categories SET sort = ?, updated_at = ? WHERE slug = ?").run(sort, updatedAt, slug);
}

export function deleteCategoryRow(db: DB, slug: string): boolean {
  return db.prepare("DELETE FROM categories WHERE slug = ?").run(slug).changes > 0;
}
