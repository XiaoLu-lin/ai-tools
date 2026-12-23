/** 业务接口类型（全局 namespace，无需 import），字段与后端 shared/types 对齐。 */
declare namespace Htools {
  type CategoryIconType = 'default' | 'lucide' | 'image' | 'svg'

  interface CategoryIcon {
    type: Exclude<CategoryIconType, 'default'>
    value: string
  }

  interface CategoryIconInput {
    type: CategoryIconType
    value: string
  }

  interface Tool {
    id: string
    name: string
    description: string
    url: string
    demoUrl: string
    image: string
    category: string
    tags: string[]
    githubLanguage: string
    githubLicense: string
    featured: boolean
    /** 详细介绍（Markdown 原文）；列表接口固定返回空字符串，仅详情接口带正文 */
    content: string
    createdAt: string
    updatedAt: string
  }

  interface ToolInput {
    name: string
    description: string
    url: string
    demoUrl: string
    image: string
    category: string
    tags: string[]
    githubLanguage: string
    githubLicense: string
    featured: boolean
    content: string
  }

  interface Stats {
    tools: number
    categories: number
  }

  interface ToolsPage {
    items: Tool[]
    total: number
    page: number
    limit: number
    hasMore: boolean
    stats: Stats
  }

  interface ToolDetail {
    tool: Tool
    related: Tool[]
  }

  interface PublicCategory {
    slug: string
    label: string
    icon: CategoryIcon
    count: number
  }

  interface AdminCategory {
    slug: string
    label: string
    labelOverride: string
    builtinLabel: string
    defaultIcon: string
    iconType: CategoryIconType
    iconValue: string
    sort: number
    hidden: boolean
    isCustom: boolean
    count: number
  }

  interface CategorySaveItem {
    slug: string
    label: string
    icon: CategoryIconInput
    hidden: boolean
  }

  interface CategoryPutInput {
    items: CategorySaveItem[]
    order: string[]
    add: { slug: string; label: string }[]
    remove: string[]
  }

  interface FooterLink {
    label: string
    url: string
  }

  interface SiteSettings {
    name: string
    subtitle: string
    iconUrl: string
    hero: {
      titleTop: string
      titleBottom: string
    }
    aboutContent: string
    footer: {
      description: string
      copyright: string
      links: FooterLink[]
    }
  }

  interface AdminSession {
    expiresAt: number
  }

  interface MeResult {
    authenticated: true
    expiresAt: number
  }

  interface UploadResult {
    url: string
    size: number
  }

  type VisitDeviceType = 'desktop' | 'mobile' | 'tablet' | 'other'
  type VisitSourceType = 'direct' | 'internal' | 'search' | 'social' | 'external'
  type VisitRange = 'today' | '7d' | '30d'
  type VisitIpMode = 'full' | 'masked' | 'hash'

  interface VisitRecord {
    id: number
    visitorId: string
    sessionId: string
    visitedAt: string
    visitDate: string
    path: string
    title: string
    referrerHost: string
    referrerPath: string
    source: VisitSourceType
    ip: string
    country: string
    province: string
    city: string
    isp: string
    deviceType: VisitDeviceType
    browser: string
    os: string
    language: string
    screen: string
    timezone: string
    userAgent: string
    isNewVisitor: boolean
  }

  interface VisitTotals {
    uv: number
    pv: number
    sessions: number
    newVisitors: number
  }

  interface VisitDailyPoint extends VisitTotals {
    date: string
  }

  interface VisitOverview extends VisitTotals {
    range: VisitRange
    timezone: string
    today: string
    trackingEnabled: boolean
    retentionDays: number
    ipMode: VisitIpMode
    prev: VisitTotals
    daily: VisitDailyPoint[]
    updatedAt: string
  }

  interface VisitRecordsSummary {
    uv: number
    pv: number
    newVisitors: number
  }

  interface VisitRecordsPage {
    items: VisitRecord[]
    total: number
    page: number
    limit: number
    summary: VisitRecordsSummary
  }

  interface VisitStatsItem {
    key: string
    pv: number
    uv: number
  }

  interface VisitStats {
    range: VisitRange
    sources: VisitStatsItem[]
    pages: VisitStatsItem[]
    devices: VisitStatsItem[]
    browsers: VisitStatsItem[]
    cities: VisitStatsItem[]
  }
}
