import type { DB } from "../../db/client.js";
import { parseTags } from "../../shared/tags.js";
import type { Tool } from "../../shared/types.js";

export interface ToolRow {
  id: string;
  name: string;
  description: string;
  url: string;
  demo_url: string;
  image: string;
  category: string;
  tags: string;
  github_language: string;
  github_license: string;
  featured: number;
  content?: string;
  created_at: string;
  updated_at: string;
}

/** 列表类查询不读取 content 大字段，仅在详情接口返回 Markdown 正文 */
const LIST_COLUMNS =
  "id, name, description, url, demo_url, image, category, tags, github_language, github_license, featured, created_at, updated_at";

export function toolFromRow(row: ToolRow): Tool {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    url: row.url,
    demoUrl: row.demo_url,
    image: row.image,
    category: row.category,
    tags: parseTags(row.tags),
    githubLanguage: row.github_language,
    githubLicense: row.github_license,
    featured: row.featured === 1,
    content: row.content ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}

export interface ToolListFilter {
  page: number;
  limit: number;
  category?: string;
  featured?: boolean;
  q?: string;
  sort?: "created" | "name";
}

export function listTools(db: DB, filter: ToolListFilter): { items: Tool[]; total: number } {
  const where: string[] = [];
  const params: string[] = [];

  if (filter.category) {
    where.push("category = ?");
    params.push(filter.category);
  }
  if (filter.featured !== undefined) {
    where.push(filter.featured ? "featured = 1" : "featured = 0");
  }
  const q = filter.q?.trim();
  if (q) {
    const like = `%${escapeLike(q)}%`;
    where.push("(name LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\' OR tags LIKE ? ESCAPE '\\')");
    params.push(like, like, like);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const totalRow = db.prepare(`SELECT COUNT(*) AS count FROM tools ${whereSql}`).get(...params) as {
    count: number;
  };
  const orderSql =
    filter.sort === "name" ? "name COLLATE NOCASE ASC, created_at DESC" : "created_at DESC, id DESC";
  const rows = db
    .prepare(`SELECT ${LIST_COLUMNS} FROM tools ${whereSql} ORDER BY ${orderSql} LIMIT ? OFFSET ?`)
    .all(...params, filter.limit, (filter.page - 1) * filter.limit) as ToolRow[];

  return { items: rows.map(toolFromRow), total: totalRow.count };
}

export function countAllTools(db: DB): number {
  return (db.prepare("SELECT COUNT(*) AS count FROM tools").get() as { count: number }).count;
}

export function getToolById(db: DB, id: string): Tool | null {
  const row = db.prepare("SELECT * FROM tools WHERE id = ?").get(id) as ToolRow | undefined;
  return row ? toolFromRow(row) : null;
}

export function getRelatedTools(db: DB, category: string, excludeId: string, limit = 4): Tool[] {
  const rows = db
    .prepare(
      `SELECT ${LIST_COLUMNS} FROM tools
       WHERE category = ? AND id != ?
       ORDER BY created_at DESC, id DESC
       LIMIT ?`
    )
    .all(category, excludeId, limit) as ToolRow[];
  return rows.map(toolFromRow);
}

export function insertTool(db: DB, tool: Tool): void {
  db.prepare(
    `INSERT INTO tools (id, name, description, url, demo_url, image, category, tags, github_language, github_license, featured, content, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    tool.id,
    tool.name,
    tool.description,
    tool.url,
    tool.demoUrl,
    tool.image,
    tool.category,
    JSON.stringify(tool.tags),
    tool.githubLanguage,
    tool.githubLicense,
    tool.featured ? 1 : 0,
    tool.content,
    tool.createdAt,
    tool.updatedAt
  );
}

export function updateTool(db: DB, tool: Tool): void {
  db.prepare(
    `UPDATE tools SET
       name = ?, description = ?, url = ?, demo_url = ?, image = ?, category = ?, tags = ?,
       github_language = ?, github_license = ?, featured = ?, content = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    tool.name,
    tool.description,
    tool.url,
    tool.demoUrl,
    tool.image,
    tool.category,
    JSON.stringify(tool.tags),
    tool.githubLanguage,
    tool.githubLicense,
    tool.featured ? 1 : 0,
    tool.content,
    tool.updatedAt,
    tool.id
  );
}

export function deleteTool(db: DB, id: string): boolean {
  return db.prepare("DELETE FROM tools WHERE id = ?").run(id).changes > 0;
}
