import type { DB } from "../../db/client.js";
import { escapeLike } from "../tools/repo.js";
import type {
  VisitDailyPoint,
  VisitDeviceType,
  VisitRecord,
  VisitRecordsPage,
  VisitRecordsSummary,
  VisitSourceType,
  VisitStatsItem,
  VisitTotals
} from "../../shared/types.js";

export interface VisitInsert {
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
  createdAt: string;
}

export function insertVisit(db: DB, row: VisitInsert): void {
  db.prepare(
    `INSERT INTO visits (
      visitor_id, session_id, visited_at, visit_date, path, title,
      referrer_host, referrer_path, source, ip, country, province, city, isp,
      device_type, browser, os, language, screen, timezone, user_agent,
      is_new_visitor, created_at
    ) VALUES (
      @visitorId, @sessionId, @visitedAt, @visitDate, @path, @title,
      @referrerHost, @referrerPath, @source, @ip, @country, @province, @city, @isp,
      @deviceType, @browser, @os, @language, @screen, @timezone, @userAgent,
      @isNewVisitor, @createdAt
    )`
  ).run({
    visitorId: row.visitorId,
    sessionId: row.sessionId,
    visitedAt: row.visitedAt,
    visitDate: row.visitDate,
    path: row.path,
    title: row.title,
    referrerHost: row.referrerHost,
    referrerPath: row.referrerPath,
    source: row.source,
    ip: row.ip,
    country: row.country,
    province: row.province,
    city: row.city,
    isp: row.isp,
    deviceType: row.deviceType,
    browser: row.browser,
    os: row.os,
    language: row.language,
    screen: row.screen,
    timezone: row.timezone,
    userAgent: row.userAgent,
    isNewVisitor: row.isNewVisitor ? 1 : 0,
    createdAt: row.createdAt
  });
}

export function hasVisitedBefore(db: DB, visitorId: string): boolean {
  const row = db.prepare("SELECT 1 AS hit FROM visits WHERE visitor_id = ? LIMIT 1").get(visitorId);
  return Boolean(row);
}

const TOTALS_SQL = `
  SELECT
    COUNT(*) AS pv,
    COUNT(DISTINCT visitor_id) AS uv,
    COUNT(DISTINCT CASE WHEN session_id <> '' THEN session_id END) AS sessions,
    COUNT(DISTINCT CASE WHEN is_new_visitor = 1 THEN visitor_id END) AS newVisitors
  FROM visits
  WHERE visit_date >= ? AND visit_date <= ?
`;

function toTotals(row: Partial<VisitTotals> | undefined): VisitTotals {
  return {
    uv: Number(row?.uv ?? 0),
    pv: Number(row?.pv ?? 0),
    sessions: Number(row?.sessions ?? 0),
    newVisitors: Number(row?.newVisitors ?? 0)
  };
}

export function aggregateVisits(db: DB, startDate: string, endDate: string): VisitTotals {
  return toTotals(db.prepare(TOTALS_SQL).get(startDate, endDate) as Partial<VisitTotals> | undefined);
}

export function dailyVisits(db: DB, startDate: string, endDate: string): VisitDailyPoint[] {
  return db
    .prepare(
      `SELECT
        visit_date AS date,
        COUNT(*) AS pv,
        COUNT(DISTINCT visitor_id) AS uv,
        COUNT(DISTINCT CASE WHEN session_id <> '' THEN session_id END) AS sessions,
        COUNT(DISTINCT CASE WHEN is_new_visitor = 1 THEN visitor_id END) AS newVisitors
      FROM visits
      WHERE visit_date >= ? AND visit_date <= ?
      GROUP BY visit_date
      ORDER BY visit_date ASC`
    )
    .all(startDate, endDate) as VisitDailyPoint[];
}

interface VisitRecordRow {
  id: number;
  visitor_id: string;
  session_id: string;
  visited_at: string;
  visit_date: string;
  path: string;
  title: string;
  referrer_host: string;
  referrer_path: string;
  source: string;
  ip: string;
  country: string;
  province: string;
  city: string;
  isp: string;
  device_type: string;
  browser: string;
  os: string;
  language: string;
  screen: string;
  timezone: string;
  user_agent: string;
  is_new_visitor: number;
}

const RECORD_COLUMNS =
  "id, visitor_id, session_id, visited_at, visit_date, path, title, referrer_host, referrer_path, source, ip, country, province, city, isp, device_type, browser, os, language, screen, timezone, user_agent, is_new_visitor";

function recordFromRow(row: VisitRecordRow): VisitRecord {
  return {
    id: row.id,
    visitorId: row.visitor_id,
    sessionId: row.session_id,
    visitedAt: row.visited_at,
    visitDate: row.visit_date,
    path: row.path,
    title: row.title,
    referrerHost: row.referrer_host,
    referrerPath: row.referrer_path,
    source: row.source as VisitSourceType,
    ip: row.ip,
    country: row.country,
    province: row.province,
    city: row.city,
    isp: row.isp,
    deviceType: row.device_type as VisitDeviceType,
    browser: row.browser,
    os: row.os,
    language: row.language,
    screen: row.screen,
    timezone: row.timezone,
    userAgent: row.user_agent,
    isNewVisitor: row.is_new_visitor === 1
  };
}

export interface VisitRecordsFilter {
  date: string;
  device: string;
  source: string;
  q: string;
  page: number;
  limit: number;
}

const RECORD_SEARCH_COLUMNS = [
  "path",
  "title",
  "ip",
  "country",
  "province",
  "city",
  "isp",
  "browser",
  "os",
  "visitor_id",
  "referrer_host",
  "source"
];

export function listVisitRecords(db: DB, filter: VisitRecordsFilter): VisitRecordsPage {
  const where: string[] = [];
  const params: Array<string | number> = [];

  if (filter.date) {
    where.push("visit_date = ?");
    params.push(filter.date);
  }
  if (filter.device) {
    where.push("device_type = ?");
    params.push(filter.device);
  }
  if (filter.source) {
    where.push("source = ?");
    params.push(filter.source);
  }
  const q = filter.q.trim();
  if (q) {
    const like = `%${escapeLike(q)}%`;
    where.push(`(${RECORD_SEARCH_COLUMNS.map((col) => `${col} LIKE ? ESCAPE '\\'`).join(" OR ")})`);
    for (let i = 0; i < RECORD_SEARCH_COLUMNS.length; i++) params.push(like);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const summary = db
    .prepare(
      `SELECT
        COUNT(*) AS pv,
        COUNT(DISTINCT visitor_id) AS uv,
        COUNT(DISTINCT CASE WHEN is_new_visitor = 1 THEN visitor_id END) AS newVisitors
      FROM visits ${whereSql}`
    )
    .get(...params) as VisitRecordsSummary;
  const total = Number(summary.pv ?? 0);
  const offset = (filter.page - 1) * filter.limit;
  const rows = db
    .prepare(
      `SELECT ${RECORD_COLUMNS} FROM visits ${whereSql} ORDER BY visited_at DESC, id DESC LIMIT ? OFFSET ?`
    )
    .all(...params, filter.limit, offset) as VisitRecordRow[];

  return {
    items: rows.map(recordFromRow),
    total,
    page: filter.page,
    limit: filter.limit,
    summary: {
      uv: Number(summary.uv ?? 0),
      pv: total,
      newVisitors: Number(summary.newVisitors ?? 0)
    }
  };
}

export type VisitGroup = "source" | "pages" | "devices" | "browsers" | "cities";

const GROUP_EXPRESSIONS: Record<VisitGroup, string> = {
  source: "source",
  pages: "path",
  devices: "device_type",
  browsers: "browser",
  cities: "CASE WHEN country = '' THEN '' ELSE country || '|' || province || '|' || city END"
};

export function groupVisits(
  db: DB,
  startDate: string,
  endDate: string,
  group: VisitGroup,
  limit: number
): VisitStatsItem[] {
  const expr = GROUP_EXPRESSIONS[group];
  return db
    .prepare(
      `SELECT ${expr} AS key, COUNT(*) AS pv, COUNT(DISTINCT visitor_id) AS uv
       FROM visits
       WHERE visit_date >= ? AND visit_date <= ?
       GROUP BY key
       ORDER BY pv DESC, uv DESC, key ASC
       LIMIT ?`
    )
    .all(startDate, endDate, limit) as VisitStatsItem[];
}

export function purgeVisitsBefore(db: DB, cutoffDate: string): number {
  return db.prepare("DELETE FROM visits WHERE visit_date < ?").run(cutoffDate).changes;
}
