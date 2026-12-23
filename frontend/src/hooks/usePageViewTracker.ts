import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

const VISITOR_KEY = 'ht_vid'
const SESSION_KEY = 'ht_sid'
const SESSION_TTL = 30 * 60 * 1000
const ID_PATTERN = /^[A-Za-z0-9_-]{16,64}$/

interface VisitPayload {
  visitorId: string
  sessionId: string
  path: string
  title: string
  prevPath: string
  referrer: string
  language: string
  screen: string
  timezone: string
}

function readStorage(kind: 'local' | 'session'): Storage | null {
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage
  } catch {
    return null
  }
}

function randomId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID().replace(/-/g, '')
    }
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16)
      crypto.getRandomValues(bytes)
      return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
    }
  } catch {
    // 降级到 Math.random
  }
  return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
}

/** 匿名访客标识（localStorage 持久化）；隐私模式等存储不可用时每次生成临时标识。 */
export function getVisitorId(): string {
  const storage = readStorage('local')
  try {
    const existing = storage?.getItem(VISITOR_KEY) ?? ''
    if (ID_PATTERN.test(existing)) return existing
    const created = randomId()
    storage?.setItem(VISITOR_KEY, created)
    return created
  } catch {
    return randomId()
  }
}

/** 30 分钟滑动过期的会话标识（sessionStorage）；过期或缺失时新建。 */
export function getSessionId(now: number = Date.now()): string {
  const storage = readStorage('session')
  try {
    const raw = storage?.getItem(SESSION_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as { id?: unknown; ts?: unknown }
      if (
        typeof parsed.id === 'string' &&
        ID_PATTERN.test(parsed.id) &&
        typeof parsed.ts === 'number' &&
        now - parsed.ts >= 0 &&
        now - parsed.ts < SESSION_TTL
      ) {
        storage?.setItem(SESSION_KEY, JSON.stringify({ id: parsed.id, ts: now }))
        return parsed.id
      }
    }
  } catch {
    // 解析失败按过期处理
  }
  const created = randomId()
  try {
    storage?.setItem(SESSION_KEY, JSON.stringify({ id: created, ts: now }))
  } catch {
    // 存储不可用时仅本次使用
  }
  return created
}

/** 只上报前台页面；后台与接口、上传路径不记录。 */
export function shouldTrackPath(pathname: string): boolean {
  if (!pathname.startsWith('/') || pathname.startsWith('//')) return false
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return false
  if (pathname.startsWith('/api/') || pathname.startsWith('/uploads/')) return false
  return true
}

function buildPayload(pathname: string, prevPath: string, isFirst: boolean): VisitPayload {
  const nav = typeof navigator !== 'undefined' ? navigator : undefined
  let timezone = ''
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
  } catch {
    timezone = ''
  }
  const width = typeof window !== 'undefined' ? Math.round(window.screen?.width || 0) : 0
  const height = typeof window !== 'undefined' ? Math.round(window.screen?.height || 0) : 0
  return {
    visitorId: getVisitorId(),
    sessionId: getSessionId(),
    path: pathname,
    title: (typeof document !== 'undefined' ? document.title : '').trim().slice(0, 120),
    prevPath: isFirst ? '' : prevPath,
    referrer: isFirst && typeof document !== 'undefined' ? document.referrer : '',
    language: (nav?.language || '').slice(0, 32),
    screen: width > 0 && height > 0 ? `${width}x${height}` : '',
    timezone: timezone.slice(0, 64),
  }
}

function sendVisit(payload: VisitPayload): void {
  try {
    const body = JSON.stringify(payload)
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' })
      if (navigator.sendBeacon('/api/visits', blob)) return
    }
    if (typeof fetch === 'function') {
      void fetch('/api/visits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
        credentials: 'same-origin',
      }).catch(() => {})
    }
  } catch {
    // 埋点失败静默，不影响页面
  }
}

/**
 * 前台轻量访问统计：路由 pathname 变化时上报一条访问流水。
 * 仅挂载在前台布局；后台路径直接跳过；同一 pathname 重复触发（如 StrictMode 双执行）只上报一次。
 */
export function usePageViewTracker(): void {
  const location = useLocation()
  const prevPathRef = useRef('')
  const lastTrackedRef = useRef('')
  const firstRef = useRef(true)

  useEffect(() => {
    const pathname = location.pathname
    if (!shouldTrackPath(pathname)) return
    if (lastTrackedRef.current === pathname) return

    sendVisit(buildPayload(pathname, prevPathRef.current, firstRef.current))
    prevPathRef.current = pathname
    lastTrackedRef.current = pathname
    firstRef.current = false
  }, [location.pathname])
}
