export const CUSTOM_SLUG_PATTERN = /^[A-Za-z][A-Za-z0-9 _-]*$/

export interface DraftItem {
  slug: string
  label: string
  builtinLabel: string
  defaultIcon: string
  iconType: Htools.CategoryIconType
  iconValue: string
  hidden: boolean
  isCustom: boolean
  count: number
  isNew: boolean
}

export function fromAdmin(item: Htools.AdminCategory): DraftItem {
  return {
    slug: item.slug,
    label: item.label,
    builtinLabel: item.builtinLabel,
    defaultIcon: item.defaultIcon,
    iconType: item.iconType,
    iconValue: item.iconValue,
    hidden: item.hidden,
    isCustom: item.isCustom,
    count: item.count,
    isNew: false,
  }
}

export function createDraftItem(slug: string, label: string): DraftItem {
  return {
    slug,
    label,
    builtinLabel: slug,
    defaultIcon: 'tags',
    iconType: 'default',
    iconValue: '',
    hidden: false,
    isCustom: true,
    count: 0,
    isNew: true,
  }
}

export function displayLabelOf(item: DraftItem): string {
  return item.label.trim() || item.builtinLabel || item.slug
}

export function previewIconOf(item: DraftItem): Htools.CategoryIcon {
  if (item.iconType === 'default') {
    return { type: 'lucide', value: item.defaultIcon || 'tags' }
  }
  if (item.iconType === 'lucide') {
    return { type: 'lucide', value: item.iconValue || item.defaultIcon || 'tags' }
  }
  return { type: item.iconType, value: item.iconValue }
}

/** 返回首条校验失败的中文提示；全部合法时返回 null。 */
export function validateDraft(draft: DraftItem[]): string | null {
  for (const item of draft) {
    const label = item.label.trim()
    if (item.isCustom && !label) return '自定义分类的名称不能为空'
    if (label.length > 24) return `分类「${label}」的名称不能超过 24 个字符`
  }
  return null
}

export function buildSavePayload(draft: DraftItem[], removedSlugs: string[]): Htools.CategoryPutInput {
  return {
    items: draft.map((item) => {
      const label = item.label.trim()
      return {
        slug: item.slug,
        label: item.isCustom ? label : label === item.builtinLabel ? '' : label,
        icon: { type: item.iconType, value: item.iconValue },
        hidden: item.hidden,
      }
    }),
    order: draft.map((item) => item.slug),
    add: draft
      .filter((item) => item.isNew)
      .map((item) => ({ slug: item.slug, label: item.label.trim() })),
    remove: removedSlugs,
  }
}
