import axios, { type AxiosError } from 'axios'
import { toast } from '@/components/ui/sonner'
import { Fetch } from './fetch'
import { notifyUnauthorized } from './session'

const reported = new WeakSet<object>()

/** 该错误是否已经由请求层弹过 toast，页面层无需重复提示。 */
export function alreadyReported(error: unknown): boolean {
  return typeof error === 'object' && error !== null && reported.has(error)
}

/** 是否因相同请求去重（cacheRequestFn: 'cancel'）被取消。取消不是失败，调用方应直接忽略。 */
export function isCancelled(error: unknown): boolean {
  return axios.isCancel(error) || (error as { code?: string } | null)?.code === 'ERR_CANCELED'
}

/** 从任意错误中取出可展示的中文提示。业务失败时是后端 alertMsg。 */
export function getErrorMessage(error: unknown, fallback = '请求失败，请稍后重试'): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message
    if (typeof message === 'string' && message) return message
  }
  return fallback
}

/** 取错误对应的状态码：业务失败取 envelope 的 statusCode，HTTP 错误取 response.status。 */
export function errorStatus(error: unknown): number | undefined {
  if (error && typeof error === 'object') {
    const statusCode = (error as { statusCode?: unknown }).statusCode
    if (typeof statusCode === 'number') return statusCode
    if (axios.isAxiosError(error)) return error.response?.status
  }
  return undefined
}

function filterEmptyFields(obj: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== '' && v !== undefined && v !== null),
  )
}

function readOtherOptions(config: unknown): { showMessage?: boolean } {
  return (
    (config as { otherOptions?: { showMessage?: boolean } } | undefined)?.otherOptions ?? {}
  )
}

/**
 * 全局 request 实例。
 *
 * - 开发期走 Vite 代理（/api → 127.0.0.1:3000），生产由 Nginx 同源反代
 * - withCredentials：HttpOnly cookie 承载后台登录态
 * - beforeResponse：后端业务失败（HTTP 200 + success=false）统一弹 toast 并 reject，
 *   reject 出的 Error.message 即 alertMsg，便于页面层展示
 * - responseError：真实 HTTP 401 广播 SESSION_EXPIRED 事件；其余 HTTP 错误统一弹 toast
 */
export const request = new Fetch({
  baseURL: '',
  timeout: 30_000,
  withCredentials: true,
  cacheRequest: true,
  cacheRequestFn: 'cancel',

  beforeRequest(config) {
    if (
      config.params &&
      typeof config.params === 'object' &&
      !(config.params instanceof URLSearchParams)
    ) {
      config.params = filterEmptyFields(config.params as Record<string, unknown>)
    }
    return config
  },

  beforeResponse(response) {
    const res = response.data as GlobalResponse<unknown>

    // 兼容裸响应（如 /healthz）：没有 success 字段就原样放行
    if (res === null || typeof res !== 'object' || typeof res.success !== 'boolean') {
      return response
    }

    if (!res.success) {
      const errMsg = res.alertMsg || '请求失败'
      const failure = new Error(errMsg) as Error & { statusCode?: number }
      failure.statusCode = res.statusCode
      if (readOtherOptions(response.config).showMessage !== false) {
        reported.add(failure)
        toast.error(errMsg)
      }
      return Promise.reject(failure)
    }

    return response
  },

  responseError(error: AxiosError) {
    if (isCancelled(error)) return Promise.reject(error)

    const { showMessage } = readOtherOptions(error.config)
    const payload = error.response?.data as Partial<GlobalResponse<unknown>> | undefined

    // 真实 HTTP 401：会话缺失或过期，通知全局登录态失效（静默请求同样广播）
    if (error.response?.status === 401) {
      if (showMessage !== false) {
        reported.add(error)
        toast.error(payload?.alertMsg || '登录已失效，请重新登录')
      }
      notifyUnauthorized()
      return Promise.reject(error)
    }

    if (error.code === 'ECONNABORTED') {
      reported.add(error)
      toast.error('请求超时，请稍后重试')
      return Promise.reject(error)
    }

    const errMsg =
      payload?.alertMsg ||
      (error.response ? '请求失败，请稍后重试' : '网络连接失败，请检查网络后重试')
    reported.add(error)
    toast.error(errMsg)
    return Promise.reject(error)
  },
})
