import { createHash } from "node:crypto";
import type { AppConfig } from "../../config.js";
import type { DB } from "../../db/client.js";
import type {
  VisitDailyPoint,
  VisitDeviceType,
  VisitIpMode,
  VisitOverview,
  VisitRange,
  VisitRecordsPage,
  VisitSourceType,
  VisitStats,
  VisitStatsItem
} from "../../shared/types.js";
import type { VisitRecordsQuery } from "../../shared/schema.js";
import { createGeoService, EMPTY_GEO, parseIpBytes, type GeoInfo, type GeoService } from "./geo.js";
import * as repo from "./repo.js";

export interface VisitService {
  geo: GeoService;
  timeZone: string;
  formatDate(date: Date): string;
  rateBuckets: Map<string, number[]>;
}

export function createVisitService(config: AppConfig): VisitService {
  const timeZone = config.statsTimezone || "Asia/Shanghai";
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    });
  } catch {
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    });
  }
  return {
    geo: createGeoService(config.geoipDataDir),
    timeZone,
    rateBuckets: new Map(),
    formatDate(date: Date): string {
      const parts = formatter.formatToParts(date);
      const pick = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((part) => part.type === type)?.value ?? "";
      return `${pick("year")}-${pick("month")}-${pick("day")}`;
    }
  };
}

// --- 日期（按统计时区的 YYYY-MM-DD 计算，不依赖服务器本地时区）---

export function addDays(dateStr: string, delta: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(year!, month! - 1, day! + delta));
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  return `${date.getUTCFullYear()}-${mm}-${dd}`;
}

export interface RangeWindow {
  start: string;
  end: string;
  prevStart: string;
  prevEnd: string;
  days: string[];
}

export function rangeWindow(range: VisitRange, today: string): RangeWindow {
  const length = range === "today" ? 1 : range === "7d" ? 7 : 30;
  const start = addDays(today, -(length - 1));
  const prevEnd = addDays(start, -1);
  const prevStart = addDays(prevEnd, -(length - 1));
  const days: string[] = [];
  for (let i = 0; i < length; i++) days.push(addDays(start, i));
  return { start, end: today, prevStart, prevEnd, days };
}

// --- UA 解析 ---

const BOT_PATTERN =
  /bot\/|bot;|bot\)|\bbot$|crawler|spider|crawling|slurp|bingpreview|facebookexternalhit|embedly|phantomjs|curl\/|wget\/|python-requests|go-http-client|scrapy|libwww-perl|okhttp|postmanruntime|insomnia|axios\/|node-fetch|undici|httpclient/i;

export function isBotUserAgent(ua: string): boolean {
  return !ua.trim() || BOT_PATTERN.test(ua);
}

export interface ParsedUserAgent {
  deviceType: VisitDeviceType;
  browser: string;
  os: string;
}

function detectDeviceType(ua: string): VisitDeviceType {
  if (/ipad|tablet|playbook|silk/i.test(ua)) return "tablet";
  if (/android/i.test(ua) && !/mobile/i.test(ua)) return "tablet";
  if (/mobile|iphone|ipod|windows phone/i.test(ua)) return "mobile";
  if (/windows nt|macintosh|mac os x|x11|linux|cros/i.test(ua)) return "desktop";
  return "other";
}

function detectBrowser(ua: string): string {
  if (/micromessenger/i.test(ua)) return "微信";
  if (/mqqbrowser|qqbrowser/i.test(ua)) return "QQ浏览器";
  if (/ucbrowser/i.test(ua)) return "UC浏览器";
  if (/edg(?:e|a|ios)?\//i.test(ua)) return "Edge";
  if (/opr\/|opera/i.test(ua)) return "Opera";
  if (/firefox\/|fxios\//i.test(ua)) return "Firefox";
  if (/crios\/|chrome\/|chromium\//i.test(ua)) return "Chrome";
  if (/safari\//i.test(ua)) return "Safari";
  return "其他";
}

function detectOs(ua: string): string {
  if (/harmonyos/i.test(ua)) return "HarmonyOS";
  if (/iphone|ipad|ipod/i.test(ua)) return "iOS";
  if (/windows phone/i.test(ua)) return "Windows Phone";
  if (/android/i.test(ua)) return "Android";
  if (/windows nt/i.test(ua)) return "Windows";
  if (/cros/i.test(ua)) return "ChromeOS";
  if (/macintosh|mac os x/i.test(ua)) return "macOS";
  if (/linux|x11/i.test(ua)) return "Linux";
  return "其他";
}

export function parseUserAgent(ua: string): ParsedUserAgent {
  return { deviceType: detectDeviceType(ua), browser: detectBrowser(ua), os: detectOs(ua) };
}

// --- 来源归类 ---

const SEARCH_HOSTS = [
  "bing.com",
  "baidu.com",
  "sogou.com",
  "so.com",
  "sm.cn",
  "yandex.ru",
  "yandex.com",
  "ya.ru",
  "duckduckgo.com",
  "search.yahoo.com",
  "yahoo.co.jp",
  "search.naver.com",
  "ecosia.org",
  "startpage.com",
  "search.brave.com",
  "ask.com",
  "qwant.com"
];

const SOCIAL_HOSTS = [
  "weibo.com",
  "weibo.cn",
  "qq.com",
  "weixin.qq.com",
  "zhihu.com",
  "douyin.com",
  "iesdouyin.com",
  "xiaohongshu.com",
  "xhslink.com",
  "bilibili.com",
  "b23.tv",
  "twitter.com",
  "x.com",
  "t.co",
  "facebook.com",
  "fb.com",
  "instagram.com",
  "reddit.com",
  "linkedin.com",
  "youtube.com",
  "youtu.be",
  "tiktok.com",
  "telegram.org",
  "t.me",
  "discord.com",
  "discord.gg",
  "juejin.cn",
  "csdn.net",
  "v2ex.com",
  "tieba.baidu.com",
  "threads.net",
  "pinterest.com",
  "douban.com",
  "kuaishou.com",
  "toutiao.com"
];

function hostMatches(host: string, domains: string[]): boolean {
  return domains.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

function isSearchHost(host: string): boolean {
  if (/(^|\.)google\.[a-z.]+$/.test(host)) return true;
  return hostMatches(host, SEARCH_HOSTS);
}

function normalizeHost(host: string): string {
  return host.trim().toLowerCase().replace(/\.$/, "").replace(/^www\./, "");
}

function parseHttpUrl(raw: string): URL | null {
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

export interface SourceInfo {
  source: VisitSourceType;
  referrerHost: string;
  referrerPath: string;
}

export function classifySource(input: {
  referrer: string;
  prevPath: string;
  siteHost: string;
}): SourceInfo {
  const siteHost = normalizeHost(input.siteHost.split(":")[0] ?? "");
  if (input.prevPath.startsWith("/")) {
    return {
      source: "internal",
      referrerHost: siteHost,
      referrerPath: input.prevPath.slice(0, 200)
    };
  }
  const referrer = input.referrer.trim() ? parseHttpUrl(input.referrer.trim()) : null;
  if (!referrer) return { source: "direct", referrerHost: "", referrerPath: "" };

  const host = normalizeHost(referrer.hostname);
  const path = `${referrer.pathname}${referrer.search}`.slice(0, 200);
  if (host === siteHost) return { source: "internal", referrerHost: "", referrerPath: path };
  if (isSearchHost(host)) return { source: "search", referrerHost: host, referrerPath: path };
  if (hostMatches(host, SOCIAL_HOSTS)) {
    return { source: "social", referrerHost: host, referrerPath: path };
  }
  return { source: "external", referrerHost: host, referrerPath: path };
}

// --- IP 存储形态 ---

export function maskIp(ip: string): string {
  const bytes = parseIpBytes(ip);
  if (!bytes) return "";
  if (bytes.length === 4) return `${bytes[0]}.${bytes[1]}.${bytes[2]}.0`;
  const groups: string[] = [];
  for (let i = 0; i < 3; i++) groups.push(bytes.readUInt16BE(i * 2).toString(16));
  return `${groups.join(":")}::`;
}

export function transformIp(ip: string, mode: VisitIpMode): string {
  const trimmed = ip.trim();
  if (!trimmed) return "";
  if (mode === "full") return trimmed;
  if (mode === "hash") return createHash("sha256").update(trimmed).digest("hex").slice(0, 16);
  return maskIp(trimmed);
}

// --- 采集 ---

export interface VisitRequestMeta {
  ip: string;
  userAgent: string;
  host: string;
  nowMs: number;
}

export interface VisitReportData {
  visitorId: string;
  sessionId: string;
  path: string;
  title: string;
  prevPath: string;
  referrer: string;
  language: string;
  screen: string;
  timezone: string;
}

export function isTrackablePath(path: string): boolean {
  if (!path.startsWith("/") || path.startsWith("//")) return false;
  if (/[\s\u0000-\u001f]/.test(path)) return false;
  if (path === "/admin" || path.startsWith("/admin/")) return false;
  if (path.startsWith("/api/") || path.startsWith("/uploads/")) return false;
  return true;
}

function allowRate(service: VisitService, key: string, nowMs: number, maxPerMinute: number): boolean {
  const windowStart = nowMs - 60_000;
  const stamps = (service.rateBuckets.get(key) ?? []).filter((stamp) => stamp > windowStart);
  if (stamps.length >= maxPerMinute) {
    service.rateBuckets.set(key, stamps);
    return false;
  }
  stamps.push(nowMs);
  service.rateBuckets.set(key, stamps);
  if (service.rateBuckets.size > 5000) {
    for (const [bucketKey, bucket] of service.rateBuckets) {
      if (!bucket.some((stamp) => stamp > windowStart)) service.rateBuckets.delete(bucketKey);
    }
  }
  return true;
}

/** 写入一条访问流水；被忽略（关闭采集、机器人、后台路径、限流）时返回 false。 */
export function recordVisit(
  db: DB,
  config: AppConfig,
  service: VisitService,
  meta: VisitRequestMeta,
  input: VisitReportData
): boolean {
  if (!config.visitTrackingEnabled) return false;

  const path = input.path.slice(0, 300);
  if (!isTrackablePath(path)) return false;

  const userAgent = meta.userAgent.slice(0, 500);
  if (isBotUserAgent(userAgent)) return false;
  if (!allowRate(service, meta.ip || "unknown", meta.nowMs, config.visitMaxPerMinute)) return false;

  const now = new Date(meta.nowMs);
  const visitedAt = now.toISOString();
  const visitDate = service.formatDate(now);
  const geo: GeoInfo = service.geo.lookup(meta.ip) ?? EMPTY_GEO;
  const ua = parseUserAgent(userAgent);
  const source = classifySource({
    referrer: input.referrer,
    prevPath: input.prevPath,
    siteHost: meta.host
  });
  const isNewVisitor = !repo.hasVisitedBefore(db, input.visitorId);

  repo.insertVisit(db, {
    visitorId: input.visitorId,
    sessionId: input.sessionId,
    visitedAt,
    visitDate,
    path,
    title: input.title.slice(0, 120),
    referrerHost: source.referrerHost,
    referrerPath: source.referrerPath,
    source: source.source,
    ip: transformIp(meta.ip, config.visitIpMode),
    country: geo.country,
    province: geo.province,
    city: geo.city,
    isp: geo.isp,
    deviceType: ua.deviceType,
    browser: ua.browser,
    os: ua.os,
    language: input.language.slice(0, 32),
    screen: input.screen.slice(0, 20),
    timezone: input.timezone.slice(0, 64),
    userAgent,
    isNewVisitor,
    createdAt: visitedAt
  });
  return true;
}

// --- 管理端统计 ---

export function getOverview(
  db: DB,
  config: AppConfig,
  service: VisitService,
  range: VisitRange,
  nowMs: number
): VisitOverview {
  const now = new Date(nowMs);
  const today = service.formatDate(now);
  const win = rangeWindow(range, today);
  const current = repo.aggregateVisits(db, win.start, win.end);
  const prev = repo.aggregateVisits(db, win.prevStart, win.prevEnd);
  const dailyMap = new Map(repo.dailyVisits(db, win.start, win.end).map((point) => [point.date, point]));
  const daily: VisitDailyPoint[] = win.days.map(
    (date) => dailyMap.get(date) ?? { date, uv: 0, pv: 0, sessions: 0, newVisitors: 0 }
  );
  return {
    range,
    timezone: service.timeZone,
    today,
    trackingEnabled: config.visitTrackingEnabled,
    retentionDays: config.visitRetentionDays,
    ipMode: config.visitIpMode,
    ...current,
    prev,
    daily,
    updatedAt: now.toISOString()
  };
}

export function getRecords(db: DB, query: VisitRecordsQuery): VisitRecordsPage {
  return repo.listVisitRecords(db, {
    date: query.date,
    device: query.device,
    source: query.source,
    q: query.q,
    page: query.page,
    limit: query.limit
  });
}

const STATS_LIMITS: Record<repo.VisitGroup, number> = {
  source: 10,
  pages: 8,
  devices: 10,
  browsers: 8,
  cities: 10
};

export function getStats(
  db: DB,
  service: VisitService,
  range: VisitRange,
  nowMs: number
): VisitStats {
  const today = service.formatDate(new Date(nowMs));
  const win = rangeWindow(range, today);
  const group = (name: repo.VisitGroup): VisitStatsItem[] =>
    repo.groupVisits(db, win.start, win.end, name, STATS_LIMITS[name]);
  return {
    range,
    sources: group("source"),
    pages: group("pages"),
    devices: group("devices"),
    browsers: group("browsers"),
    cities: group("cities")
  };
}

/** 删除超过保留期的流水（保留今天在内的最近 N 天）；retentionDays 为 0 表示永久保留。 */
export function purgeExpiredVisits(
  db: DB,
  config: AppConfig,
  service: VisitService,
  nowMs: number
): number {
  if (config.visitRetentionDays <= 0) return 0;
  const today = service.formatDate(new Date(nowMs));
  const cutoff = addDays(today, -(config.visitRetentionDays - 1));
  return repo.purgeVisitsBefore(db, cutoff);
}
