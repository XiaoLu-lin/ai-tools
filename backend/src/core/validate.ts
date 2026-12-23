import type { ZodType } from "zod";
import { AppError } from "./response.js";

/** 用 zod 校验入参，失败时抛出带首条中文提示的 AppError(400)。 */
export function validate<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  throw new AppError(400, issue?.message || "参数校验失败");
}
