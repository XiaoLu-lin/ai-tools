import type { FastifyInstance } from "fastify";
import type { AppContext } from "../../app-context.js";
import { getClientIp } from "../../core/request-ip.js";
import { ok } from "../../core/response.js";
import { validate } from "../../core/validate.js";
import {
  visitOverviewQuerySchema,
  visitRecordsQuerySchema,
  visitReportSchema,
  visitStatsQuerySchema
} from "../../shared/schema.js";
import { createVisitService, getOverview, getRecords, getStats, recordVisit } from "./service.js";

export function registerVisitRoutes(app: FastifyInstance, ctx: AppContext): void {
  const service = createVisitService(ctx.config);

  // 公开埋点上报：无论是否被过滤都返回成功，不向客户端暴露过滤细节
  app.post("/api/visits", async (request) => {
    const input = validate(visitReportSchema, request.body ?? {});
    const userAgent = request.headers["user-agent"];
    recordVisit(
      ctx.db,
      ctx.config,
      service,
      {
        ip: getClientIp(request, ctx.config.trustProxy),
        userAgent: typeof userAgent === "string" ? userAgent : "",
        host: request.hostname,
        nowMs: ctx.now() * 1000
      },
      input
    );
    return ok(null);
  });

  app.get("/api/admin/visits/overview", { preHandler: ctx.requireAdmin }, async (request) => {
    const query = validate(visitOverviewQuerySchema, request.query);
    return ok(getOverview(ctx.db, ctx.config, service, query.range, ctx.now() * 1000));
  });

  app.get("/api/admin/visits/records", { preHandler: ctx.requireAdmin }, async (request) => {
    const query = validate(visitRecordsQuerySchema, request.query);
    return ok(getRecords(ctx.db, query));
  });

  app.get("/api/admin/visits/stats", { preHandler: ctx.requireAdmin }, async (request) => {
    const query = validate(visitStatsQuerySchema, request.query);
    return ok(getStats(ctx.db, service, query.range, ctx.now() * 1000));
  });
}
