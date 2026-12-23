import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { FastifyInstance } from "fastify";
import type { AppContext } from "../../app-context.js";
import { AppError, ok } from "../../core/response.js";
import { detectImageType } from "./image-type.js";

function isFileTooLargeError(error: unknown): boolean {
  const candidate = error as { code?: string; statusCode?: number };
  return candidate?.code === "FST_REQ_FILE_TOO_LARGE" || candidate?.statusCode === 413;
}

export function registerUploadRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.post("/api/admin/uploads", { preHandler: ctx.requireAdmin }, async (request) => {
    let part;
    try {
      part = await request.file();
    } catch (error) {
      if (isFileTooLargeError(error)) {
        throw new AppError(413, `图片不能超过 ${ctx.config.maxUploadMb}MB`);
      }
      throw new AppError(400, "上传请求格式不正确");
    }
    if (!part) throw new AppError(400, "请选择要上传的图片");

    let buffer: Buffer;
    try {
      buffer = await part.toBuffer();
    } catch (error) {
      if (isFileTooLargeError(error)) {
        throw new AppError(413, `图片不能超过 ${ctx.config.maxUploadMb}MB`);
      }
      throw new AppError(400, "图片上传失败，请重试");
    }

    const detected = detectImageType(buffer);
    if (!detected) {
      throw new AppError(400, "仅支持 PNG、JPG、WebP、GIF、ICO 格式的图片（不支持 SVG）");
    }

    const now = new Date();
    const year = String(now.getUTCFullYear());
    const month = String(now.getUTCMonth() + 1).padStart(2, "0");
    const dir = join(ctx.config.uploadDir, year, month);
    mkdirSync(dir, { recursive: true });
    const filename = `${randomBytes(8).toString("hex")}.${detected.ext}`;
    writeFileSync(join(dir, filename), buffer);

    return ok({ url: `/uploads/${year}/${month}/${filename}`, size: buffer.length });
  });
}
