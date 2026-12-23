import { randomBytes } from "node:crypto";

/**
 * 由标题生成文章 slug：
 * - 含 ASCII 字母数字时转成 kebab-case；
 * - 纯中文等无法生成的情况用 `post-<8位随机hex>` 占位。
 */
export function slugifyTitle(title: string): string {
  const ascii = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 80)
    .replace(/-+$/g, "");

  if (ascii.length >= 2 && /[a-z]/.test(ascii)) {
    return ascii;
  }
  return `post-${randomBytes(4).toString("hex")}`;
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
