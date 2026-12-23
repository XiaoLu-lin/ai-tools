import type { FastifyInstance } from "fastify";
import type { AppContext } from "../../app-context.js";
import { ok } from "../../core/response.js";
import { validate } from "../../core/validate.js";
import {
  adminArticlesQuerySchema,
  articleInputSchema,
  articlesQuerySchema
} from "../../shared/schema.js";
import {
  createArticle,
  deleteArticleById,
  getAdminArticle,
  getArticleDetail,
  listAdminArticlesPage,
  listArticlesPage,
  updateArticleById
} from "./service.js";

export function registerPublicArticleRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get("/api/articles", async (request) => {
    const query = validate(articlesQuerySchema, request.query);
    return ok(listArticlesPage(ctx.db, query));
  });

  app.get<{ Params: { slug: string } }>("/api/articles/:slug", async (request) => {
    return ok(getArticleDetail(ctx.db, request.params.slug));
  });
}

export function registerAdminArticleRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get("/api/admin/articles", { preHandler: ctx.requireAdmin }, async (request) => {
    const query = validate(adminArticlesQuerySchema, request.query);
    return ok(listAdminArticlesPage(ctx.db, query));
  });

  app.get<{ Params: { id: string } }>(
    "/api/admin/articles/:id",
    { preHandler: ctx.requireAdmin },
    async (request) => {
      return ok({ article: getAdminArticle(ctx.db, request.params.id) });
    }
  );

  app.post("/api/admin/articles", { preHandler: ctx.requireAdmin }, async (request) => {
    const input = validate(articleInputSchema, request.body);
    return ok({ article: createArticle(ctx.db, input, ctx.isoNow()) });
  });

  app.put<{ Params: { id: string } }>(
    "/api/admin/articles/:id",
    { preHandler: ctx.requireAdmin },
    async (request) => {
      const input = validate(articleInputSchema, request.body);
      return ok({ article: updateArticleById(ctx.db, request.params.id, input, ctx.isoNow()) });
    }
  );

  app.delete<{ Params: { id: string } }>(
    "/api/admin/articles/:id",
    { preHandler: ctx.requireAdmin },
    async (request) => {
      deleteArticleById(ctx.db, request.params.id);
      return ok({ id: request.params.id });
    }
  );
}
