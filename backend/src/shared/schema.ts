import { z } from "zod";
import { CATEGORY_ICON_NAME_SET } from "./icons.js";
import { SLUG_PATTERN } from "./slug.js";

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && Boolean(url.hostname);
  } catch {
    return false;
  }
}

export function isUploadPath(value: string): boolean {
  return /^\/uploads\/[A-Za-z0-9/_-]+\.(png|jpe?g|webp|gif|ico)$/i.test(value) && !value.includes("..");
}

export function isDefaultIconPath(value: string): boolean {
  return /^\/defaults\/tool-icons\/[a-z0-9-]+\.svg$/.test(value);
}

export function isImageUrl(value: string): boolean {
  return isHttpUrl(value) || isUploadPath(value) || isDefaultIconPath(value);
}

const httpUrlSchema = z
  .string({ error: "请填写链接" })
  .trim()
  .min(1, "请填写链接")
  .max(500, "链接不能超过 500 个字符")
  .refine(isHttpUrl, "链接必须以 http:// 或 https:// 开头且格式正确");

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .max(500, "链接不能超过 500 个字符")
  .refine((value) => value === "" || isHttpUrl(value), "链接必须以 http:// 或 https:// 开头且格式正确")
  .default("");

const imageFieldSchema = z
  .string()
  .trim()
  .max(500, "图片地址不能超过 500 个字符")
  .refine((value) => value === "" || isImageUrl(value), "图片地址需为 http(s) 链接或站内图片地址")
  .default("");

export const tagsSchema = z
  .array(z.string().trim().min(1, "标签不能为空").max(24, "单个标签不能超过 24 个字符"))
  .max(8, "标签最多 8 个")
  .transform((list) => [...new Set(list)])
  .default([]);

const pageSchema = z.coerce.number().int("页码必须为整数").min(1, "页码最小为 1").max(100000, "页码过大").default(1);
const limitSchema = (fallback: number) =>
  z.coerce.number().int("每页数量必须为整数").min(1, "每页数量最小为 1").max(48, "每页数量最大为 48").default(fallback);

export const toolsQuerySchema = z.object({
  page: pageSchema,
  limit: limitSchema(12),
  category: z.string().trim().max(48, "分类名过长").default(""),
  featured: z
    .enum(["1", "true", "0", "false", ""], { error: "精选参数不合法" })
    .optional()
    .transform((value) =>
      value === "1" || value === "true" ? true : value === "0" || value === "false" ? false : undefined
    ),
  q: z.string().trim().max(100, "搜索词不能超过 100 个字符").default(""),
  sort: z.enum(["created", "name"], { error: "排序参数不合法" }).default("created")
});

export type ToolsQuery = z.infer<typeof toolsQuerySchema>;

export const articlesQuerySchema = z.object({
  page: pageSchema,
  limit: limitSchema(9),
  category: z.string().trim().max(48, "分类名过长").default(""),
  tag: z.string().trim().max(24, "标签过长").default(""),
  q: z.string().trim().max(100, "搜索词不能超过 100 个字符").default("")
});

export type ArticlesQuery = z.infer<typeof articlesQuerySchema>;

export const adminArticlesQuerySchema = z.object({
  page: pageSchema,
  limit: limitSchema(20),
  q: z.string().trim().max(100, "搜索词不能超过 100 个字符").default(""),
  status: z.enum(["all", "published", "draft"], { error: "状态参数不合法" }).default("all"),
  category: z.string().trim().max(48).default("")
});

export type AdminArticlesQuery = z.infer<typeof adminArticlesQuerySchema>;

export const toolInputSchema = z.object({
  name: z.string({ error: "请输入工具名称" }).trim().min(1, "请输入工具名称").max(80, "工具名称不能超过 80 个字符"),
  description: z
    .string({ error: "请输入工具简介" })
    .trim()
    .min(1, "请输入工具简介")
    .max(500, "简介不能超过 500 个字符"),
  url: httpUrlSchema,
  demoUrl: optionalHttpUrlSchema,
  image: imageFieldSchema,
  category: z.string({ error: "请选择分类" }).trim().min(1, "请选择分类").max(48, "分类标识不能超过 48 个字符"),
  tags: tagsSchema,
  githubLanguage: z.string().trim().max(40, "开发语言不能超过 40 个字符").default(""),
  githubLicense: z.string().trim().max(40, "开源协议不能超过 40 个字符").default(""),
  featured: z.boolean().default(false),
  content: z
    .string({ error: "工具详细介绍必须为文本" })
    .max(50000, "详细介绍不能超过 50000 个字符")
    .default("")
});

export type ToolInput = z.infer<typeof toolInputSchema>;

export const articleInputSchema = z.object({
  title: z.string({ error: "请输入文章标题" }).trim().min(1, "请输入文章标题").max(120, "标题不能超过 120 个字符"),
  slug: z
    .string()
    .trim()
    .max(100, "slug 不能超过 100 个字符")
    .refine((value) => value === "" || SLUG_PATTERN.test(value), "slug 只能包含小写字母、数字和连字符，且不能以连字符开头或结尾")
    .default(""),
  summary: z.string().trim().max(300, "摘要不能超过 300 个字符").default(""),
  content: z
    .string({ error: "请输入正文" })
    .min(1, "请输入正文")
    .max(100000, "正文不能超过 100000 个字符"),
  coverImage: imageFieldSchema,
  category: z.string().trim().max(48, "分类名不能超过 48 个字符").default(""),
  tags: tagsSchema,
  published: z.boolean().default(false)
});

export type ArticleInput = z.infer<typeof articleInputSchema>;

export const footerLinkSchema = z.object({
  label: z.string().trim().min(1, "链接名称不能为空").max(20, "链接名称不能超过 20 个字符"),
  url: httpUrlSchema
});

export const siteSettingsSchema = z.object({
  name: z.string({ error: "请输入站点名称" }).trim().min(1, "请输入站点名称").max(40, "站点名称不能超过 40 个字符"),
  subtitle: z.string().trim().max(120, "副标题不能超过 120 个字符").default(""),
  iconUrl: imageFieldSchema,
  hero: z
    .object({
      titleTop: z.string().trim().max(40, "第一行标题不能超过 40 个字符").default(""),
      titleBottom: z.string().trim().max(40, "第二行标题不能超过 40 个字符").default("")
    })
    .default({ titleTop: "", titleBottom: "" }),
  aboutContent: z.string().max(50000, "关于页内容不能超过 50000 个字符").default(""),
  footer: z
    .object({
      description: z.string().trim().max(200, "页脚描述不能超过 200 个字符").default(""),
      copyright: z.string().trim().max(200, "版权文案不能超过 200 个字符").default(""),
      links: z.array(footerLinkSchema).max(12, "页脚链接最多 12 条").default([])
    })
    .default({ description: "", copyright: "", links: [] })
});

export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;

export const categoryIconInputSchema = z.object({
  type: z.enum(["default", "lucide", "image", "svg"], { error: "图标类型不合法" }),
  value: z.string().max(40000, "图标内容过长").default("")
});

export const categoryCustomSlugSchema = z
  .string()
  .trim()
  .min(1, "请输入分类标识")
  .max(48, "分类标识不能超过 48 个字符")
  .regex(/^[A-Za-z][A-Za-z0-9 _-]*$/, "分类标识只能包含字母、数字、空格、下划线和连字符，且以字母开头");

export const categoryPutSchema = z.object({
  items: z
    .array(
      z.object({
        slug: z.string().trim().min(1, "分类标识不能为空").max(48),
        label: z.string().trim().max(24, "分类名称不能超过 24 个字符").default(""),
        icon: categoryIconInputSchema,
        hidden: z.boolean().default(false)
      })
    )
    .max(200, "分类数量过多"),
  order: z.array(z.string()).max(200, "分类数量过多").default([]),
  add: z
    .array(
      z.object({
        slug: categoryCustomSlugSchema,
        label: z.string().trim().min(1, "请输入分类名称").max(24, "分类名称不能超过 24 个字符")
      })
    )
    .max(50, "一次最多新增 50 个分类")
    .default([]),
  remove: z.array(z.string()).max(50, "一次最多删除 50 个分类").default([])
});

export type CategoryPutInput = z.infer<typeof categoryPutSchema>;

export const loginSchema = z.object({
  password: z.string({ error: "请输入密码" }).min(1, "请输入密码").max(200, "密码过长")
});

export function assertLucideIconName(name: string): boolean {
  return CATEGORY_ICON_NAME_SET.has(name);
}

// --- 访问统计 ---

const visitRangeSchema = z.enum(["today", "7d", "30d"], { error: "统计范围参数不合法" }).default("today");

function isDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year!, month! - 1, day!));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month! - 1 && date.getUTCDate() === day
  );
}

export const visitReportSchema = z.object({
  visitorId: z
    .string({ error: "缺少访客标识" })
    .trim()
    .regex(/^[A-Za-z0-9_-]{16,64}$/, "访客标识不合法"),
  sessionId: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{0,64}$/, "会话标识不合法")
    .default(""),
  path: z.string({ error: "缺少访问路径" }).trim().min(1, "缺少访问路径").max(300, "访问路径过长"),
  title: z.string().trim().max(120, "页面标题过长").default(""),
  prevPath: z.string().trim().max(300, "上一页路径过长").default(""),
  referrer: z.string().trim().max(500, "来源地址过长").default(""),
  language: z.string().trim().max(32, "语言参数过长").default(""),
  screen: z
    .string()
    .trim()
    .max(20, "屏幕参数过长")
    .regex(/^(\d{1,5}x\d{1,5})?$/, "屏幕参数不合法")
    .default(""),
  timezone: z.string().trim().max(64, "时区参数过长").default("")
});

export type VisitReportInput = z.infer<typeof visitReportSchema>;

export const visitOverviewQuerySchema = z.object({
  range: visitRangeSchema
});

export const visitRecordsQuerySchema = z.object({
  date: z
    .string()
    .trim()
    .max(10, "日期格式应为 YYYY-MM-DD")
    .refine((value) => value === "" || isDateString(value), "日期格式应为 YYYY-MM-DD")
    .default(""),
  page: pageSchema,
  limit: limitSchema(20),
  device: z
    .enum(["", "desktop", "mobile", "tablet", "other"], { error: "设备类型参数不合法" })
    .default(""),
  source: z
    .enum(["", "direct", "internal", "search", "social", "external"], { error: "来源参数不合法" })
    .default(""),
  q: z.string().trim().max(100, "搜索词不能超过 100 个字符").default("")
});

export type VisitRecordsQuery = z.infer<typeof visitRecordsQuerySchema>;

export const visitStatsQuerySchema = z.object({
  range: visitRangeSchema
});
