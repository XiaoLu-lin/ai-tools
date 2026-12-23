import axios from 'axios'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import * as authApi from '@/api-services/modules/auth'
import { SESSION_EXPIRED } from '@/utils/request/session'

interface AuthValue {
  user: Htools.AdminSession | null
  /** 首次用 cookie 恢复登录态尚未完成时为 true，路由守卫需等待 */
  loading: boolean
  offline: boolean
  retry: () => void
  signIn: (password: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

/** 全局登录态（单管理员）。挂载在 RouterProvider 外层，路由守卫才能读到。 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Htools.AdminSession | null>(null)
  const [loading, setLoading] = useState(true)
  const [offline, setOffline] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  useEffect(() => {
    let alive = true
    let timer: number | undefined
    const expire = () => {
      setUser(null)
      setOffline(false)
      setLoading(false)
    }
    const restore = async () => {
      setOffline(false)
      try {
        const res = await authApi.me()
        if (!alive) return
        const data = res.data.data
        setUser(data ? { expiresAt: data.expiresAt } : null)
        setOffline(false)
        setLoading(false)
      } catch (error) {
        if (!alive) return
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          expire()
          return
        }
        setOffline(true)
        timer = window.setTimeout(retry, 5000)
      }
    }
    window.addEventListener(SESSION_EXPIRED, expire)
    const slow = window.setTimeout(() => {
      if (alive) setOffline(true)
    }, 6000)
    void restore().finally(() => window.clearTimeout(slow))
    return () => {
      alive = false
      window.clearTimeout(slow)
      window.clearTimeout(timer)
      window.removeEventListener(SESSION_EXPIRED, expire)
    }
  }, [attempt, retry])

  const signIn = useCallback(async (password: string): Promise<void> => {
    const res = await authApi.login({ password })
    const data = res.data.data
    setUser(data ? { expiresAt: data.expiresAt } : null)
    setOffline(false)
    setLoading(false)
  }, [])

  const signOut = useCallback(async (): Promise<void> => {
    await authApi.logout()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, offline, retry, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth 必须在 AuthProvider 内使用')
  return ctx
}
