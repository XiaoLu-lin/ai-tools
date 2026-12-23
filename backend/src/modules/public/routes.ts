import type { FastifyInstance } from "fastify";
import type { AppContext } from "../../app-context.js";
import { ok } from "../../core/response.js";
import { validate } from "../../core/validate.js";
import { toolsQuerySchema } from "../../shared/schema.js";
import { listPublicCategories } from "../categories/service.js";
import { getToolDetail, listToolsPage } from "../tools/service.js";

export function registerPublicRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get("/api/categories", async () => ok(listPublicCategories(ctx.db)));

  app.get("/api/tools", async (request) => {
    const query = validate(toolsQuerySchema, request.query);
    return ok(
      listToolsPage(ctx.db, {
        page: query.page,
        limit: query.limit,
        category: query.category || undefined,
        featured: query.featured,
        q: query.q || undefined,
        sort: query.sort
      })
    );
  });

  app.get<{ Params: { id: string } }>("/api/tools/:id", async (request) => {
    return ok(getToolDetail(ctx.db, request.params.id));
  });
}
