export interface GlobalResponse<T = unknown> {
  success: boolean;
  data: T | null;
  alertMsg: string;
  statusCode: number;
  errorMsg?: string;
  traceLogId?: string;
}

export interface AppErrorOptions {
  /** 实际返回的 HTTP 状态码，默认 200（业务失败走 HTTP 200 + success:false）。 */
  httpStatus?: number;
  errorMsg?: string;
}

export class AppError extends Error {
  readonly statusCode: number;
  readonly alertMsg: string;
  readonly httpStatus: number;
  readonly errorMsg?: string;

  constructor(statusCode: number, alertMsg: string, options: AppErrorOptions = {}) {
    super(alertMsg);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.alertMsg = alertMsg;
    this.httpStatus = options.httpStatus ?? 200;
    this.errorMsg = options.errorMsg;
  }
}

export function ok<T>(data: T): GlobalResponse<T> {
  return { success: true, data, alertMsg: "", statusCode: 200 };
}

export function fail(
  statusCode: number,
  alertMsg: string,
  errorMsg?: string,
  traceLogId?: string
): GlobalResponse<null> {
  const payload: GlobalResponse<null> = { success: false, data: null, alertMsg, statusCode };
  if (errorMsg) payload.errorMsg = errorMsg;
  if (traceLogId) payload.traceLogId = traceLogId;
  return payload;
}
