/** 公共类型：与后端 GlobalResponse 契约保持一致的全局响应包裹。 */
declare global {
  interface GlobalResponse<T = unknown> {
    /** 业务是否成功 */
    success: boolean
    /** 业务数据 */
    data: T | null
    /** 给用户看的错误提示 */
    alertMsg: string
    /** 业务状态码：200 成功 / 400 校验失败 / 401 未登录 / 404 不存在 / 409 冲突 ... */
    statusCode: number
    /** 供开发调试的错误信息 */
    errorMsg?: string
    /** 日志追踪号 */
    traceLogId?: string
  }
}

export {}
