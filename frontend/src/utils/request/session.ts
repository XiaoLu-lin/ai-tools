/** 登录态失效事件：任意接口返回真实 HTTP 401 时广播，AuthProvider 监听后清空登录态。 */
export const SESSION_EXPIRED = 'ht:unauthorized'

export function notifyUnauthorized(): void {
  window.dispatchEvent(new Event(SESSION_EXPIRED))
}
