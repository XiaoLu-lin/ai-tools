import type { FastifyInstance } from "fastify";
import type { AppContext } from "../../app-context.js";
import { ok } from "../../core/response.js";
import { validate } from "../../core/validate.js";
import { toolInputSchema, toolsQuerySchema } from "../../shared/schema.js";
import { createTool, deleteToolById, listToolsPage, updateToolById } from "./service.js";

export function registerAdminToolRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get("/api/admin/tools", { preHandler: ctx.requireAdmin }, async (request) => {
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

  app.post("/api/admin/tools", { preHandler: ctx.requireAdmin }, async (request) => {
    const input = validate(toolInputSchema, request.body);
    return ok({ tool: createTool(ctx.db, input, ctx.isoNow()) });
  });

  app.put<{ Params: { id: string } }>(
    "/api/admin/tools/:id",
    { preHandler: ctx.requireAdmin },
    async (request) => {
      const input = validate(toolInputSchema, request.body);
      return ok({ tool: updateToolById(ctx.db, request.params.id, input, ctx.isoNow()) });
    }
  );

  app.delete<{ Params: { id: string } }>(
    "/api/admin/tools/:id",
    { preHandler: ctx.requireAdmin },
    async (request) => {
      deleteToolById(ctx.db, request.params.id);
      return ok({ id: request.params.id });
    }
  );
}
