import { randomBytes } from "node:crypto";
import type { DB } from "../../db/client.js";
import { AppError } from "../../core/response.js";
import type { AdminArticlesQuery, ArticleInput, ArticlesQuery } from "../../shared/schema.js";
import { slugifyTitle } from "../../shared/slug.js";
import { nowIso } from "../../shared/time.js";
import type { Article, ArticleNeighbor, ArticleSummary } from "../../shared/types.js";
import { createId } from "../../shared/ids.js";
import {
  countPublishedByCategory,
  deleteArticle,
  findArticleBySlug,
  getArticleById,
  getPublishedArticleBySlug,
  getPublishedNeighbors,
  insertArticle,
  listAdminArticles,
  listPublishedArticles,
  updateArticle
} from "./repo.js";

export interface ArticlesPage {
  items: ArticleSummary[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
  categories: { category: string; count: number }[];
}

export function listArticlesPage(db: DB, query: ArticlesQuery): ArticlesPage {
  const { items, total } = listPublishedArticles(db, query);
  return {
    items,
    total,
    page: query.page,
    limit: query.limit,
    hasMore: query.page * query.limit < total,
    categories: countPublishedByCategory(db)
  };
}

export function getArticleDetail(
  db: DB,
  slug: string
): { article: Article; prev: ArticleNeighbor | null; next: ArticleNeighbor | null } {
  const article = getPublishedArticleBySlug(db, slug);
  if (!article) throw new AppError(404, "文章不存在或尚未发布");
  const { prev, next } = getPublishedNeighbors(db, article);
  return { article, prev, next };
}

function assertSlugAvailable(db: DB, slug: string, excludeId?: string): void {
  const existing = findArticleBySlug(db, slug);
  if (existing && existing.id !== excludeId) {
    throw new AppError(409, "slug 已被其他文章占用，请更换一个");
  }
}

export function createArticle(db: DB, input: ArticleInput, now: string = nowIso()): Article {
  let slug = input.slug;
  if (slug) {
    assertSlugAvailable(db, slug);
  } else {
    slug = slugifyTitle(input.title);
    if (findArticleBySlug(db, slug)) {
      let candidate = "";
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const base = slugifyTitle(input.title);
        candidate = `${base.replace(/-[0-9a-f]{8}$/, "")}-${randomBytes(3).toString("hex")}`;
        if (!findArticleBySlug(db, candidate)) break;
      }
      slug = candidate;
    }
  }

  const article: Article = {
    id: createId(),
    slug,
    title: input.title,
    summary: input.summary,
    content: input.content,
    coverImage: input.coverImage,
    category: input.category,
    tags: input.tags,
    published: input.published,
    publishedAt: input.published ? now : null,
    createdAt: now,
    updatedAt: now
  };
  insertArticle(db, article);
  return article;
}

export function updateArticleById(db: DB, id: string, input: ArticleInput, now: string = nowIso()): Article {
  const existing = getArticleById(db, id);
  if (!existing) throw new AppError(404, "文章不存在或已删除");

  const slug = input.slug || existing.slug;
  if (slug !== existing.slug) {
    assertSlugAvailable(db, slug, existing.id);
  }

  const article: Article = {
    ...existing,
    slug,
    title: input.title,
    summary: input.summary,
    content: input.content,
    coverImage: input.coverImage,
    category: input.category,
    tags: input.tags,
    published: input.published,
    publishedAt: input.published ? (existing.publishedAt ?? now) : existing.publishedAt,
    updatedAt: now
  };
  updateArticle(db, article);
  return article;
}

export function deleteArticleById(db: DB, id: string): void {
  if (!deleteArticle(db, id)) {
    throw new AppError(404, "文章不存在或已删除");
  }
}

export function listAdminArticlesPage(
  db: DB,
  query: AdminArticlesQuery
): { items: ArticleSummary[]; total: number; page: number; limit: number; hasMore: boolean } {
  const { items, total } = listAdminArticles(db, query);
  return {
    items,
    total,
    page: query.page,
    limit: query.limit,
    hasMore: query.page * query.limit < total
  };
}

export function getAdminArticle(db: DB, id: string): Article {
  const article = getArticleById(db, id);
  if (!article) throw new AppError(404, "文章不存在或已删除");
  return article;
}
