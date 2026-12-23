export interface BuiltinCategory {
  slug: string;
  label: string;
  icon: string;
}

/** 内置分类（slug 沿用 htools 的英文键，中文名与默认图标由本站定义）。 */
export const BUILTIN_CATEGORIES: BuiltinCategory[] = [
  { slug: "AI Tools", label: "AI 工具", icon: "bot" },
  { slug: "Developer Tools", label: "开发者工具", icon: "terminal" },
  { slug: "Backend", label: "后端", icon: "server" },
  { slug: "Database", label: "数据库", icon: "database" },
  { slug: "Web Framework", label: "Web 框架", icon: "code-xml" },
  { slug: "UI Framework", label: "UI 框架", icon: "layout-grid" },
  { slug: "API Tools", label: "API 工具", icon: "braces" },
  { slug: "Productivity", label: "效率工具", icon: "briefcase" },
  { slug: "Short Link", label: "短链接", icon: "link" },
  { slug: "Analytics", label: "网站分析", icon: "chart-line" },
  { slug: "Blog", label: "博客", icon: "notebook-pen" },
  { slug: "Image Hosting", label: "图床", icon: "image" },
  { slug: "Browser Extension", label: "浏览器插件", icon: "puzzle" },
  { slug: "Prototype", label: "原型设计", icon: "square-pen" },
  { slug: "Authentication", label: "身份认证", icon: "shield" },
  { slug: "Payment", label: "支付服务", icon: "credit-card" },
  { slug: "Ideas Creativity", label: "创意灵感", icon: "lightbulb" },
  { slug: "Ads", label: "广告联盟", icon: "flag" },
  { slug: "I18N", label: "国际化", icon: "languages" },
  { slug: "Customer Support", label: "客户服务", icon: "headphones" },
  { slug: "Docs Tools", label: "文档工具", icon: "file-text" },
  { slug: "Font Resources", label: "字体资源", icon: "palette" },
  { slug: "Screen Recording", label: "录屏工具", icon: "video" },
  { slug: "Info Channel", label: "信息渠道", icon: "rss" },
  { slug: "Project Management", label: "项目管理", icon: "clipboard-list" },
  { slug: "Deploy Service", label: "部署服务", icon: "cloud" },
  { slug: "Protocol Generator", label: "协议生成", icon: "network" },
  { slug: "Icon Resources", label: "图标资源", icon: "component" },
  { slug: "Media Resources", label: "媒体资源", icon: "library" },
  { slug: "Media Tools", label: "媒体工具", icon: "clapperboard" },
  { slug: "SSL Certificate", label: "网站证书", icon: "lock" },
  { slug: "Logo Design", label: "标志设计", icon: "palette" },
  { slug: "Domain Service", label: "域名服务", icon: "globe" },
  { slug: "Product Launch", label: "产品发布", icon: "rocket" },
  { slug: "Tunnel", label: "隧道", icon: "cable" },
  { slug: "Acceleration", label: "加速", icon: "zap" },
  { slug: "Speed Test", label: "测速", icon: "timer" },
  { slug: "Monitoring", label: "监控", icon: "monitor" },
  { slug: "Other Tools", label: "其他工具", icon: "wrench" },
  { slug: "Email", label: "邮箱", icon: "mail" },
  { slug: "File Sharing", label: "文件分享", icon: "files" },
  { slug: "SEO Opt", label: "SEO 优化", icon: "search" }
];

export const BUILTIN_CATEGORY_MAP = new Map(BUILTIN_CATEGORIES.map((item) => [item.slug, item]));

export const DEFAULT_TOOL_CATEGORY = "Other Tools";
export const DEFAULT_CATEGORY_ICON = "tags";

export function builtinCategoryLabel(slug: string): string {
  return BUILTIN_CATEGORY_MAP.get(slug)?.label ?? slug;
}

export function builtinCategoryIcon(slug: string): string {
  return BUILTIN_CATEGORY_MAP.get(slug)?.icon ?? DEFAULT_CATEGORY_ICON;
}
