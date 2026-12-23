import type { FastifyRequest } from "fastify";

/** 读取客户端 IP：开启信任代理时优先 X-Real-IP → X-Forwarded-For 首项 → socket。 */
export function getClientIp(request: FastifyRequest, trustProxy: boolean): string {
  if (trustProxy) {
    const realIp = request.headers["x-real-ip"];
    if (typeof realIp === "string" && realIp.trim()) return realIp.trim();
    const forwarded = request.headers["x-forwarded-for"];
    if (typeof forwarded === "string" && forwarded.trim()) {
      return forwarded.split(",")[0]!.trim();
    }
  }
  return request.ip || request.socket.remoteAddress || "unknown";
}
