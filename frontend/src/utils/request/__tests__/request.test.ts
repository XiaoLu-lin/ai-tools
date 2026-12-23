import { AxiosError, CanceledError, type AxiosInstance, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from '@/components/ui/sonner'
import { alreadyReported, errorStatus, getErrorMessage, isCancelled, request } from '@/utils/request'
import { SESSION_EXPIRED } from '@/utils/request/session'

const internal = request as unknown as { instance: AxiosInstance }

function envelope(overrides: Record<string, unknown> = {}) {
  return { success: true, data: null, alertMsg: '', statusCode: 200, ...overrides }
}

function okResponse(config: InternalAxiosRequestConfig, body: unknown): AxiosResponse {
  return { data: body, status: 200, statusText: 'OK', headers: {}, config }
}

function httpError(config: InternalAxiosRequestConfig, status: number, body?: unknown): AxiosError {
  return new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, undefined, {
    data: body,
    status,
    statusText: 'Error',
    headers: {},
    config,
  })
}

let captured: InternalAxiosRequestConfig | null = null

function respondWith(body: unknown) {
  internal.instance.defaults.adapter = async (config) => {
    captured = config as InternalAxiosRequestConfig
    return okResponse(captured, body)
  }
}

function rejectWith(error: unknown) {
  internal.instance.defaults.adapter = async (config) => {
    captured = config as InternalAxiosRequestConfig
    throw error instanceof AxiosError ? error : new AxiosError('Request failed', 'ERR_NETWORK', captured)
  }
}

beforeEach(() => {
  captured = null
  internal.instance.defaults.adapter = async (config) => okResponse(config as InternalAxiosRequestConfig, envelope())
})

describe('request 实例', () => {
  it('成功响应原样返回 AxiosResponse，并过滤空 query 字段', async () => {
    respondWith(envelope({ data: { pong: true } }))
    const res = await request.get<GlobalResponse<{ pong: boolean }>>('/api/ping', {
      query: { x: 1, empty: '', skip: undefined, nil: null },
    })
    expect(res.data.data).toEqual({ pong: true })
    expect(captured?.params).toEqual({ x: 1 })
  })

  it('业务失败（HTTP 200 + success=false）：弹 toast 并 reject 带 statusCode 的错误', async () => {
    const errorSpy = vi.spyOn(toast, 'error')
    respondWith(envelope({ success: false, alertMsg: '分类标识「x」已存在', statusCode: 409 }))
    const error = await request.get('/api/admin/categories').then(
      () => null,
      (err: unknown) => err,
    )
    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe('分类标识「x」已存在')
    expect(errorStatus(error)).toBe(409)
    expect(alreadyReported(error)).toBe(true)
    expect(getErrorMessage(error)).toBe('分类标识「x」已存在')
    expect(errorSpy).toHaveBeenCalledWith('分类标识「x」已存在')
  })

  it('showMessage=false 时业务失败不弹 toast', async () => {
    const errorSpy = vi.spyOn(toast, 'error')
    respondWith(envelope({ success: false, alertMsg: '已存在', statusCode: 400 }))
    const error = await request
      .get('/api/quiet', undefined, { showMessage: false, cacheRequest: false })
      .then(
        () => null,
        (err: unknown) => err,
      )
    expect((error as Error).message).toBe('已存在')
    expect(alreadyReported(error)).toBe(false)
    expect(errorSpy).not.toHaveBeenCalled()
  })

  it('真实 HTTP 401 派发 SESSION_EXPIRED 事件', async () => {
    const errorSpy = vi.spyOn(toast, 'error')
    const listener = vi.fn()
    window.addEventListener(SESSION_EXPIRED, listener)
    internal.instance.defaults.adapter = async (config) => {
      throw httpError(config as InternalAxiosRequestConfig, 401, {
        success: false,
        alertMsg: '登录已失效，请重新登录',
        statusCode: 401,
      })
    }
    const error = await request
      .get('/api/auth/me', undefined, { showMessage: false, cacheRequest: false })
      .then(
        () => null,
        (err: unknown) => err,
      )
    window.removeEventListener(SESSION_EXPIRED, listener)
    expect(listener).toHaveBeenCalledTimes(1)
    expect(errorSpy).not.toHaveBeenCalled()
    expect(errorStatus(error)).toBe(401)
  })

  it('HTTP 401 默认显示后端 alertMsg', async () => {
    const errorSpy = vi.spyOn(toast, 'error')
    internal.instance.defaults.adapter = async (config) => {
      throw httpError(config as InternalAxiosRequestConfig, 401, {
        success: false,
        alertMsg: '登录已失效，请重新登录',
        statusCode: 401,
      })
    }
    await request.get('/api/admin/secret', undefined, { cacheRequest: false }).catch(() => null)
    expect(errorSpy).toHaveBeenCalledWith('登录已失效，请重新登录')
  })

  it('HTTP 500 无 alertMsg 时显示通用错误提示', async () => {
    const errorSpy = vi.spyOn(toast, 'error')
    internal.instance.defaults.adapter = async (config) => {
      throw httpError(config as InternalAxiosRequestConfig, 500, { message: 'boom' })
    }
    const error = await request
      .get('/api/server-error', undefined, { cacheRequest: false })
      .then(
        () => null,
        (err: unknown) => err,
      )
    expect(errorSpy).toHaveBeenCalledWith('请求失败，请稍后重试')
    expect(errorStatus(error)).toBe(500)
  })

  it('网络错误提示检查网络', async () => {
    const errorSpy = vi.spyOn(toast, 'error')
    rejectWith(null)
    await request.get('/api/network', undefined, { cacheRequest: false }).catch(() => null)
    expect(errorSpy).toHaveBeenCalledWith('网络连接失败，请检查网络后重试')
  })

  it('相同 GET 请求默认 cancel 策略：前一个被取消，后一个正常返回', async () => {
    const resolvers: Array<() => void> = []
    internal.instance.defaults.adapter = (config) =>
      new Promise((resolve, reject) => {
        const signal = (config as InternalAxiosRequestConfig).signal as AbortSignal | undefined
        if (signal?.aborted) {
          reject(new CanceledError())
          return
        }
        signal?.addEventListener('abort', () => reject(new CanceledError()), { once: true })
        resolvers.push(() => resolve(okResponse(config as InternalAxiosRequestConfig, envelope({ data: { n: resolvers.length } }))))
      })

    const first = request.get<GlobalResponse<{ n: number }>>('/api/slow').then(
      () => null,
      (err: unknown) => err,
    )
    const second = request.get<GlobalResponse<{ n: number }>>('/api/slow')
    await vi.waitFor(() => expect(resolvers.length).toBe(1))
    resolvers[0]!()

    const res = await second
    expect(res.data.data).toEqual({ n: 1 })
    const firstError = await first
    expect(isCancelled(firstError)).toBe(true)
  })

  it('cacheRequestFn=return 时复用进行中的相同请求', async () => {
    let adapterCalls = 0
    internal.instance.defaults.adapter = async (config) => {
      adapterCalls += 1
      await new Promise((resolve) => setTimeout(resolve, 10))
      return okResponse(config as InternalAxiosRequestConfig, envelope({ data: { reused: true } }))
    }
    const first = request.get<GlobalResponse<{ reused: boolean }>>('/api/reuse', undefined, {
      cacheRequest: true,
      cacheRequestFn: 'return',
    })
    const second = request.get<GlobalResponse<{ reused: boolean }>>('/api/reuse', undefined, {
      cacheRequest: true,
      cacheRequestFn: 'return',
    })
    expect(second).toBe(first)
    const [a, b] = await Promise.all([first, second])
    expect(b.data.data).toEqual({ reused: true })
    expect(a.data.data).toEqual({ reused: true })
    expect(adapterCalls).toBe(1)
  })
})

describe('辅助函数', () => {
  it('getErrorMessage 与 errorStatus', () => {
    expect(getErrorMessage(new Error('boom'))).toBe('boom')
    expect(getErrorMessage(null, '兜底')).toBe('兜底')
    expect(errorStatus({ statusCode: 404 })).toBe(404)
    const axiosError = new AxiosError('fail', 'ERR_BAD_RESPONSE', undefined, undefined, {
      status: 502,
      data: null,
      statusText: 'Bad Gateway',
      headers: {},
      config: {} as InternalAxiosRequestConfig,
    })
    expect(errorStatus(axiosError)).toBe(502)
    expect(isCancelled(new CanceledError())).toBe(true)
  })
})
