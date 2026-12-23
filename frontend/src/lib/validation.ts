/** 与后端表单校验保持一致的基础校验规则。 */

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return (url.protocol === 'http:' || url.protocol === 'https:') && Boolean(url.hostname)
  } catch {
    return false
  }
}

const UPLOAD_PATH_PATTERN = /^\/uploads\/[A-Za-z0-9/_-]+\.(png|jpe?g|webp|gif|ico)$/i
const DEFAULT_ICON_PATH_PATTERN = /^\/defaults\/tool-icons\/[a-z0-9-]+\.svg$/

export function isUploadPath(value: string): boolean {
  return UPLOAD_PATH_PATTERN.test(value) && !value.includes('..')
}

export function isDefaultIconPath(value: string): boolean {
  return DEFAULT_ICON_PATH_PATTERN.test(value)
}

export function isImageUrl(value: string): boolean {
  return isHttpUrl(value) || isUploadPath(value) || isDefaultIconPath(value)
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** 逗号（中英文）/换行分隔的标签文本 → 去重后的标签数组。 */
export function parseTags(text: string): string[] {
  const seen = new Set<string>()
  const tags: string[] = []
  for (const raw of text.split(/[,，\n]/)) {
    const tag = raw.trim()
    if (!tag || seen.has(tag)) continue
    seen.add(tag)
    tags.push(tag)
  }
  return tags
}

/** 由标题生成 ASCII slug（纯中文等非 ASCII 标题返回空串，交由后端生成随机 slug）。 */
export function slugifyAscii(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '')
}
