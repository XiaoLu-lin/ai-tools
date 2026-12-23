import type { DB } from "../../db/client.js";
import type { AdminArticlesQuery } from "../../shared/schema.js";
import { parseTags } from "../../shared/tags.js";
import type { Article, ArticleNeighbor, ArticleSummary } from "../../shared/types.js";
import { escapeLike } from "../tools/repo.js";

export interface ArticleRow {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content: string;
  cover_image: string;
  category: string;
  tags: string;
  published: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export function articleFromRow(row: ArticleRow): Article {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    content: row.content,
    coverImage: row.cover_image,
    category: row.category,
    tags: parseTags(row.tags),
    published: row.published === 1,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function articleSummaryFromRow(row: ArticleRow): ArticleSummary {
  const { content: _content, ...summary } = articleFromRow(row);
  void _content;
  return summary;
}

export interface PublishedArticlesFilter {
  page: number;
  limit: number;
  category: string;
  tag: string;
  q: string;
}

/** trigram 分词对少于 3 个字符的词无法匹配，全部词都 ≥3 字符时才走 FTS。 */
export function shouldUseFts(q: string): boolean {
  const tokens = q.trim().split(/\s+/).filter(Boolean);
  return tokens.length > 0 && tokens.every((token) => [...token].length >= 3);
}

function buildFtsQuery(q: string): string {
  return q
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => `"${token.replace(/"/g, '""')}"`)
    .join(" ");
}

function queryPublishedArticles(
  db: DB,
  filter: PublishedArticlesFilter,
  search: { fts?: string; likeTokens?: string[] }
): { items: ArticleSummary[]; total: number } {
  const where: string[] = ["a.published = 1"];
  const params: (string | number)[] = [];

  if (filter.category) {
    where.push("a.category = ?");
    params.push(filter.category);
  }
  if (filter.tag) {
    where.push("EXISTS (SELECT 1 FROM json_each(a.tags) WHERE json_each.value = ?)");
    params.push(filter.tag);
  }

  let from = "FROM articles a";
  if (search.fts) {
    from = "FROM articles a JOIN articles_fts ON articles_fts.rowid = a.rowid";
    where.push("articles_fts MATCH ?");
    params.push(search.fts);
  } else if (search.likeTokens && search.likeTokens.length > 0) {
    for (const token of search.likeTokens) {
      const like = `%${escapeLike(token)}%`;
      where.push(
        "(a.title LIKE ? ESCAPE '\\' OR a.summary LIKE ? ESCAPE '\\' OR a.content LIKE ? ESCAPE '\\')"
      );
      params.push(like, like, like);
    }
  }

  const whereSql = where.join(" AND ");
  const total = (
    db.prepare(`SELECT COUNT(*) AS count ${from} WHERE ${whereSql}`).get(...params) as { count: number }
  ).count;
  const rows = db
    .prepare(
      `SELECT a.* ${from} WHERE ${whereSql}
       ORDER BY a.published_at DESC, a.id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, filter.limit, (filter.page - 1) * filter.limit) as ArticleRow[];

  return { items: rows.map(articleSummaryFromRow), total };
}

export function listPublishedArticles(
  db: DB,
  filter: PublishedArticlesFilter
): { items: ArticleSummary[]; total: number } {
  const q = filter.q.trim();
  if (q && shouldUseFts(q)) {
    try {
      return queryPublishedArticles(db, filter, { fts: buildFtsQuery(q) });
    } catch {
      // FTS 查询异常时回退 LIKE，保证搜索结果可用
    }
  }
  const likeTokens = q.split(/\s+/).filter(Boolean);
  return queryPublishedArticles(db, filter, { likeTokens });
}

export function countPublishedByCategory(db: DB): { category: string; count: number }[] {
  return db
    .prepare(
      `SELECT category, COUNT(*) AS count FROM articles
       WHERE published = 1 AND category != ''
       GROUP BY category
       ORDER BY count DESC, category ASC`
    )
    .all() as { category: string; count: number }[];
}

export function getPublishedArticleBySlug(db: DB, slug: string): Article | null {
  const row = db.prepare("SELECT * FROM articles WHERE slug = ? AND published = 1").get(slug) as
    | ArticleRow
    | undefined;
  return row ? articleFromRow(row) : null;
}

export function getPublishedNeighbors(
  db: DB,
  article: Article
): { prev: ArticleNeighbor | null; next: ArticleNeighbor | null } {
  const publishedAt = article.publishedAt ?? article.createdAt;
  const prev = db
    .prepare(
      `SELECT slug, title FROM articles
       WHERE published = 1 AND (published_at > ? OR (published_at = ? AND id > ?))
       ORDER BY published_at ASC, id ASC
       LIMIT 1`
    )
    .get(publishedAt, publishedAt, article.id) as ArticleNeighbor | undefined;
  const next = db
    .prepare(
      `SELECT slug, title FROM articles
       WHERE published = 1 AND (published_at < ? OR (published_at = ? AND id < ?))
       ORDER BY published_at DESC, id DESC
       LIMIT 1`
    )
    .get(publishedAt, publishedAt, article.id) as ArticleNeighbor | undefined;
  return { prev: prev ?? null, next: next ?? null };
}

export function listAdminArticles(
  db: DB,
  filter: AdminArticlesQuery
): { items: ArticleSummary[]; total: number } {
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (filter.status === "published") where.push("published = 1");
  if (filter.status === "draft") where.push("published = 0");
  if (filter.category) {
    where.push("category = ?");
    params.push(filter.category);
  }
  const q = filter.q.trim();
  if (q) {
    const like = `%${escapeLike(q)}%`;
    where.push("(title LIKE ? ESCAPE '\\' OR summary LIKE ? ESCAPE '\\' OR slug LIKE ? ESCAPE '\\')");
    params.push(like, like, like);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = (
    db.prepare(`SELECT COUNT(*) AS count FROM articles ${whereSql}`).get(...params) as { count: number }
  ).count;
  const rows = db
    .prepare(
      `SELECT * FROM articles ${whereSql}
       ORDER BY updated_at DESC, id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, filter.limit, (filter.page - 1) * filter.limit) as ArticleRow[];

  return { items: rows.map(articleSummaryFromRow), total };
}

export function getArticleById(db: DB, id: string): Article | null {
  const row = db.prepare("SELECT * FROM articles WHERE id = ?").get(id) as ArticleRow | undefined;
  return row ? articleFromRow(row) : null;
}

export function findArticleBySlug(db: DB, slug: string): Article | null {
  const row = db.prepare("SELECT * FROM articles WHERE slug = ?").get(slug) as ArticleRow | undefined;
  return row ? articleFromRow(row) : null;
}

export function insertArticle(db: DB, article: Article): void {
  db.prepare(
    `INSERT INTO articles (id, slug, title, summary, content, cover_image, category, tags, published, published_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    article.id,
    article.slug,
    article.title,
    article.summary,
    article.content,
    article.coverImage,
    article.category,
    JSON.stringify(article.tags),
    article.published ? 1 : 0,
    article.publishedAt,
    article.createdAt,
    article.updatedAt
  );
}

export function updateArticle(db: DB, article: Article): void {
  db.prepare(
    `UPDATE articles SET
       slug = ?, title = ?, summary = ?, content = ?, cover_image = ?, category = ?, tags = ?,
       published = ?, published_at = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    article.slug,
    article.title,
    article.summary,
    article.content,
    article.coverImage,
    article.category,
    JSON.stringify(article.tags),
    article.published ? 1 : 0,
    article.publishedAt,
    article.updatedAt,
    article.id
  );
}

export function deleteArticle(db: DB, id: string): boolean {
  return db.prepare("DELETE FROM articles WHERE id = ?").run(id).changes > 0;
}
