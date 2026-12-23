export interface Tool {
  id: string;
  name: string;
  description: string;
  url: string;
  demoUrl: string;
  image: string;
  category: string;
  tags: string[];
  githubLanguage: string;
  githubLicense: string;
  featured: boolean;
  /** 详细介绍（Markdown 原文）；列表接口不返回正文，固定为空字符串 */
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content: string;
  coverImage: string;
  category: string;
  tags: string[];
  published: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ArticleSummary = Omit<Article, "content">;

export interface ArticleNeighbor {
  slug: string;
  title: string;
}

export type CategoryIconType = "default" | "lucide" | "image" | "svg";

export interface CategoryIcon {
  type: Exclude<CategoryIconType, "default">;
  value: string;
}

export interface FooterLink {
  label: string;
  url: string;
}

export interface SiteSettings {
  name: string;
  subtitle: string;
  iconUrl: string;
  hero: {
    titleTop: string;
    titleBottom: string;
  };
  aboutContent: string;
  footer: {
    description: string;
    copyright: string;
    links: FooterLink[];
  };
}

export type VisitDeviceType = "desktop" | "mobile" | "tablet" | "other";
export type VisitSourceType = "direct" | "internal" | "search" | "social" | "external";
export type VisitRange = "today" | "7d" | "30d";
export type VisitIpMode = "full" | "masked" | "hash";

export interface VisitRecord {
  id: number;
  visitorId: string;
  sessionId: string;
  visitedAt: string;
  visitDate: string;
  path: string;
  title: string;
  referrerHost: string;
  referrerPath: string;
  source: VisitSourceType;
  ip: string;
  country: string;
  province: string;
  city: string;
  isp: string;
  deviceType: VisitDeviceType;
  browser: string;
  os: string;
  language: string;
  screen: string;
  timezone: string;
  userAgent: string;
  isNewVisitor: boolean;
}

export interface VisitTotals {
  uv: number;
  pv: number;
  sessions: number;
  newVisitors: number;
}

export interface VisitDailyPoint extends VisitTotals {
  date: string;
}

export interface VisitOverview extends VisitTotals {
  range: VisitRange;
  timezone: string;
  today: string;
  trackingEnabled: boolean;
  retentionDays: number;
  ipMode: VisitIpMode;
  prev: VisitTotals;
  daily: VisitDailyPoint[];
  updatedAt: string;
}

export interface VisitRecordsSummary {
  uv: number;
  pv: number;
  newVisitors: number;
}

export interface VisitRecordsPage {
  items: VisitRecord[];
  total: number;
  page: number;
  limit: number;
  summary: VisitRecordsSummary;
}

export interface VisitStatsItem {
  key: string;
  pv: number;
  uv: number;
}

export interface VisitStats {
  range: VisitRange;
  sources: VisitStatsItem[];
  pages: VisitStatsItem[];
  devices: VisitStatsItem[];
  browsers: VisitStatsItem[];
  cities: VisitStatsItem[];
}

export interface CategoryRow {
  slug: string;
  label: string;
  icon_type: CategoryIconType;
  icon_value: string;
  sort: number;
  hidden: number;
  is_custom: number;
  created_at: string;
  updated_at: string;
}

export interface PublicCategory {
  slug: string;
  label: string;
  icon: CategoryIcon;
  count: number;
}

export interface AdminCategory {
  slug: string;
  label: string;
  labelOverride: string;
  builtinLabel: string;
  defaultIcon: string;
  iconType: CategoryIconType;
  iconValue: string;
  sort: number;
  hidden: boolean;
  isCustom: boolean;
  count: number;
}
