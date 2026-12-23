import type { FastifyInstance } from "fastify";
import type { AppContext } from "../../app-context.js";
import { validate } from "../../core/validate.js";
import { ok } from "../../core/response.js";
import { categoryPutSchema } from "../../shared/schema.js";
import { listAdminCategories, saveCategories } from "./service.js";

export function registerAdminCategoryRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get("/api/admin/categories", { preHandler: ctx.requireAdmin }, async () => {
    return ok({ items: listAdminCategories(ctx.db) });
  });

  app.put("/api/admin/categories", { preHandler: ctx.requireAdmin }, async (request) => {
    const payload = validate(categoryPutSchema, request.body);
    const items = saveCategories(ctx.db, payload, ctx.isoNow());
    return ok({ items });
  });
}
