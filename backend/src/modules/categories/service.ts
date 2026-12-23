import type { DB } from "../../db/client.js";
import { AppError } from "../../core/response.js";
import { sanitizeCategorySvg } from "../../core/svg.js";
import {
  BUILTIN_CATEGORY_MAP,
  builtinCategoryIcon,
  builtinCategoryLabel
} from "../../shared/categories.js";
import { assertLucideIconName, isImageUrl, type CategoryPutInput } from "../../shared/schema.js";
import { nowIso } from "../../shared/time.js";
import type { AdminCategory, CategoryIcon, CategoryIconType, PublicCategory } from "../../shared/types.js";
import {
  countToolsInCategory,
  deleteCategoryRow,
  getCategoryRow,
  getCategoryToolCounts,
  insertCategoryRow,
  listCategoryRows,
  setCategorySort,
  updateCategoryRow,
  type CategoryRow
} from "./repo.js";

export function resolveCategoryLabel(row: Pick<CategoryRow, "slug" | "label" | "is_custom">): string {
  if (row.label) return row.label;
  return row.is_custom === 1 ? row.slug : builtinCategoryLabel(row.slug);
}

export function resolveCategoryIcon(
  row: Pick<CategoryRow, "slug" | "icon_type" | "icon_value">
): CategoryIcon {
  if (
    (row.icon_type === "lucide" || row.icon_type === "image" || row.icon_type === "svg") &&
    row.icon_value
  ) {
    return { type: row.icon_type, value: row.icon_value };
  }
  return { type: "lucide", value: builtinCategoryIcon(row.slug) };
}

/** 前台分类筛选条：未隐藏且至少有一个工具的分类。 */
export function listPublicCategories(db: DB): PublicCategory[] {
  const counts = getCategoryToolCounts(db);
  return listCategoryRows(db)
    .filter((row) => row.hidden !== 1 && (counts.get(row.slug) ?? 0) > 0)
    .map((row) => ({
      slug: row.slug,
      label: resolveCategoryLabel(row),
      icon: resolveCategoryIcon(row),
      count: counts.get(row.slug) ?? 0
    }));
}

export function countPublicCategories(db: DB): number {
  return listPublicCategories(db).length;
}

export function listAdminCategories(db: DB): AdminCategory[] {
  const counts = getCategoryToolCounts(db);
  return listCategoryRows(db).map((row) => ({
    slug: row.slug,
    label: resolveCategoryLabel(row),
    labelOverride: row.label,
    builtinLabel: BUILTIN_CATEGORY_MAP.get(row.slug)?.label ?? row.slug,
    defaultIcon: builtinCategoryIcon(row.slug),
    iconType: row.icon_type,
    iconValue: row.icon_value,
    sort: row.sort,
    hidden: row.hidden === 1,
    isCustom: row.is_custom === 1,
    count: counts.get(row.slug) ?? 0
  }));
}

/** 分类选择器选项（含隐藏分类），用于工具表单。 */
export function listCategoryOptions(db: DB): { slug: string; label: string }[] {
  return listCategoryRows(db).map((row) => ({ slug: row.slug, label: resolveCategoryLabel(row) }));
}

function normalizeIcon(slug: string, label: string, icon: { type: CategoryIconType; value: string }): {
  iconType: CategoryIconType;
  iconValue: string;
} {
  if (icon.type === "lucide") {
    if (!assertLucideIconName(icon.value)) {
      throw new AppError(400, `分类「${label}」选择的图标不在可选列表中`);
    }
    return { iconType: "lucide", iconValue: icon.value };
  }
  if (icon.type === "image") {
    const value = icon.value.trim();
    if (!value || !isImageUrl(value)) {
      throw new AppError(400, `分类「${label}」的图片图标地址不合法`);
    }
    return { iconType: "image", iconValue: value };
  }
  if (icon.type === "svg") {
    return { iconType: "svg", iconValue: sanitizeCategorySvg(icon.value) };
  }
  void slug;
  return { iconType: "default", iconValue: "" };
}

export function saveCategories(db: DB, payload: CategoryPutInput, now: string = nowIso()): AdminCategory[] {

  const run = db.transaction(() => {
    for (const slug of payload.remove) {
      const row = getCategoryRow(db, slug);
      if (!row || row.is_custom !== 1) continue;
      const label = resolveCategoryLabel(row);
      const count = countToolsInCategory(db, slug);
      if (count > 0) {
        throw new AppError(409, `分类「${label}」下还有 ${count} 个工具，无法删除`);
      }
      deleteCategoryRow(db, slug);
    }

    for (const item of payload.add) {
      const slug = item.slug.trim();
      if (getCategoryRow(db, slug) || BUILTIN_CATEGORY_MAP.has(slug)) {
        throw new AppError(409, `分类标识「${slug}」已存在，请更换`);
      }
      const maxSort = (
        db.prepare("SELECT COALESCE(MAX(sort), -1) AS maxSort FROM categories").get() as { maxSort: number }
      ).maxSort;
      insertCategoryRow(db, {
        slug,
        label: item.label.trim(),
        icon_type: "default",
        icon_value: "",
        sort: maxSort + 1,
        hidden: 0,
        is_custom: 1,
        created_at: now,
        updated_at: now
      });
    }

    for (const item of payload.items) {
      const row = getCategoryRow(db, item.slug);
      if (!row) continue;
      const displayLabel = resolveCategoryLabel(row);
      let label = item.label.trim();
      if (row.is_custom === 1) {
        if (!label) throw new AppError(400, `分类「${displayLabel}」的名称不能为空`);
      } else {
        const builtinLabel = BUILTIN_CATEGORY_MAP.get(row.slug)?.label;
        if (label === builtinLabel) label = "";
      }
      const { iconType, iconValue } = normalizeIcon(row.slug, displayLabel, item.icon);
      updateCategoryRow(db, row.slug, {
        label,
        icon_type: iconType,
        icon_value: iconValue,
        hidden: item.hidden ? 1 : 0,
        updated_at: now
      });
    }

    const seen = new Set<string>();
    let sort = 0;
    for (const slug of payload.order) {
      if (seen.has(slug)) continue;
      if (!getCategoryRow(db, slug)) continue;
      seen.add(slug);
      setCategorySort(db, slug, sort, now);
      sort += 1;
    }
    for (const row of listCategoryRows(db)) {
      if (seen.has(row.slug)) continue;
      setCategorySort(db, row.slug, sort, now);
      sort += 1;
    }
  });
  run();

  return listAdminCategories(db);
}
