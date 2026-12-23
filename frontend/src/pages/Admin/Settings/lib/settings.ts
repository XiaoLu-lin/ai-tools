import { isHttpUrl } from '@/lib/validation'

export const MAX_LINKS = 12

export interface LinkRow {
  key: string
  label: string
  url: string
}

export interface SettingsForm {
  name: string
  subtitle: string
  iconUrl: string
  heroTitleTop: string
  heroTitleBottom: string
  aboutContent: string
  footerDescription: string
  footerCopyright: string
  links: LinkRow[]
}

export type ScalarField =
  | 'name'
  | 'subtitle'
  | 'heroTitleTop'
  | 'heroTitleBottom'
  | 'aboutContent'
  | 'footerDescription'
  | 'footerCopyright'

export type ScalarFormField = Exclude<keyof SettingsForm, 'links'>

export interface SettingsErrors {
  name?: string
  subtitle?: string
  heroTitleTop?: string
  heroTitleBottom?: string
  aboutContent?: string
  footerDescription?: string
  footerCopyright?: string
  linksCount?: string
  links?: Record<string, { label?: string; url?: string }>
}

export function newLinkKey(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `link-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function fromSettings(settings: Htools.SiteSettings): SettingsForm {
  return {
    name: settings.name,
    subtitle: settings.subtitle,
    iconUrl: settings.iconUrl,
    heroTitleTop: settings.hero.titleTop,
    heroTitleBottom: settings.hero.titleBottom,
    aboutContent: settings.aboutContent,
    footerDescription: settings.footer.description,
    footerCopyright: settings.footer.copyright,
    links: settings.footer.links.map((link) => ({
      key: newLinkKey(),
      label: link.label,
      url: link.url,
    })),
  }
}

export function toSettings(form: SettingsForm): Htools.SiteSettings {
  return {
    name: form.name.trim(),
    subtitle: form.subtitle.trim(),
    iconUrl: form.iconUrl.trim(),
    hero: {
      titleTop: form.heroTitleTop.trim(),
      titleBottom: form.heroTitleBottom.trim(),
    },
    aboutContent: form.aboutContent,
    footer: {
      description: form.footerDescription.trim(),
      copyright: form.footerCopyright.trim(),
      links: form.links
        .map((link) => ({ label: link.label.trim(), url: link.url.trim() }))
        .filter((link) => link.label || link.url),
    },
  }
}

export function serialize(form: SettingsForm): string {
  return JSON.stringify(toSettings(form))
}

export function validate(form: SettingsForm): SettingsErrors {
  const errors: SettingsErrors = {}
  const name = form.name.trim()
  if (!name) errors.name = '请输入站点名称'
  else if (name.length > 40) errors.name = '站点名称不能超过 40 个字符'
  if (form.subtitle.trim().length > 120) errors.subtitle = '副标题不能超过 120 个字符'
  if (form.heroTitleTop.trim().length > 40) errors.heroTitleTop = '第一行标题不能超过 40 个字符'
  if (form.heroTitleBottom.trim().length > 40) {
    errors.heroTitleBottom = '第二行标题不能超过 40 个字符'
  }
  if (form.aboutContent.length > 50000) errors.aboutContent = '关于页内容不能超过 50000 个字符'
  if (form.footerDescription.trim().length > 200) {
    errors.footerDescription = '页脚描述不能超过 200 个字符'
  }
  if (form.footerCopyright.trim().length > 200) {
    errors.footerCopyright = '版权文案不能超过 200 个字符'
  }
  if (form.links.length > MAX_LINKS) errors.linksCount = `页脚链接最多 ${MAX_LINKS} 条`

  const linkErrors: Record<string, { label?: string; url?: string }> = {}
  for (const link of form.links) {
    const label = link.label.trim()
    const url = link.url.trim()
    if (!label && !url) continue
    const err: { label?: string; url?: string } = {}
    if (!label) err.label = '请填写链接名称'
    else if (label.length > 20) err.label = '链接名称不能超过 20 个字符'
    if (!url) err.url = '请填写链接地址'
    else if (url.length > 500 || !isHttpUrl(url)) {
      err.url = '链接需以 http:// 或 https:// 开头且格式正确'
    }
    if (err.label || err.url) linkErrors[link.key] = err
  }
  if (Object.keys(linkErrors).length > 0) errors.links = linkErrors
  return errors
}
