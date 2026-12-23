import { request } from '@/utils/request'

/** 管理员登录：成功后后端下发 HttpOnly 会话 Cookie。 */
export function login(params: { password: string }) {
  return request.post<GlobalResponse<Htools.AdminSession>>(
    '/api/auth/login',
    { data: params },
    { cacheRequest: false },
  )
}

/** 退出登录：后端销毁会话并清除 Cookie。 */
export function logout() {
  return request.post<GlobalResponse<null>>('/api/auth/logout', undefined, { cacheRequest: false })
}

/** 用 Cookie 恢复登录态；未登录返回真实 HTTP 401，属正常态，静默处理。 */
export function me() {
  return request.get<GlobalResponse<Htools.MeResult>>('/api/auth/me', undefined, {
    showMessage: false,
    cacheRequestFn: 'return',
  })
}
