import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { createMemoryRouter, Link, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getSessionId,
  getVisitorId,
  shouldTrackPath,
  usePageViewTracker,
} from '@/hooks/usePageViewTracker'

const ID_PATTERN = /^[A-Za-z0-9_-]{16,64}$/

interface CapturedBeacon {
  url: string
  blob: Blob
}

let beacons: CapturedBeacon[] = []
let beaconResult = true

function installBeacon(): void {
  Object.defineProperty(navigator, 'sendBeacon', {
    configurable: true,
    writable: true,
    value: (url: string, data?: unknown) => {
      beacons.push({ url, blob: data as Blob })
      return beaconResult
    },
  })
}

function removeBeacon(): void {
  delete (navigator as unknown as { sendBeacon?: unknown }).sendBeacon
}

function blobToText(blob: Blob): Promise<string> {
  if (typeof blob.text === 'function') return blob.text()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error)
    reader.readAsText(blob)
  })
}

async function readPayloads(): Promise<Record<string, unknown>[]> {
  return Promise.all(
    beacons.map(async ({ blob }) => JSON.parse(await blobToText(blob)) as Record<string, unknown>),
  )
}

function Tracker({ linkTo, linkLabel = '跳转' }: { linkTo?: string; linkLabel?: string }) {
  usePageViewTracker()
  return linkTo ? <Link to={linkTo}>{linkLabel}</Link> : null
}

function renderTracker(initialEntry: string, options: { strict?: boolean } = {}) {
  const router = createMemoryRouter(
    [
      { path: '/', element: <Tracker linkTo="/tools" linkLabel="去工具导航" /> },
      { path: '/tools', element: <Tracker linkTo="/tools/t-1" linkLabel="去详情" /> },
      { path: '/tools/:id', element: <Tracker linkTo="/about" linkLabel="去关于" /> },
      { path: '/about', element: <Tracker /> },
      { path: '/admin/tools', element: <Tracker linkTo="/" linkLabel="回首页" /> },
    ],
    { initialEntries: [initialEntry] },
  )
  const tree = <RouterProvider router={router} />
  render(options.strict ? <StrictMode>{tree}</StrictMode> : tree)
  return router
}

beforeEach(() => {
  beacons = []
  beaconResult = true
  installBeacon()
  document.title = '测试页'
})

afterEach(() => {
  removeBeacon()
})

describe('usePageViewTracker 埋点', () => {
  it('首次访问上报完整 payload，站内跳转附带 prevPath 且访客/会话标识保持不变', async () => {
    renderTracker('/')
    await waitFor(() => expect(beacons).toHaveLength(1))
    const [first] = await readPayloads()

    expect(beacons[0].url).toBe('/api/visits')
    expect(first).toMatchObject({
      path: '/',
      title: '测试页',
      prevPath: '',
      referrer: '',
      language: navigator.language,
    })
    expect(first.visitorId).toMatch(ID_PATTERN)
    expect(first.sessionId).toMatch(ID_PATTERN)
    expect(first.screen).toMatch(/^(\d{1,5}x\d{1,5})?$/)
    expect(first.timezone).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone || '')
    expect(localStorage.getItem('ht_vid')).toBe(first.visitorId)
    expect(JSON.parse(sessionStorage.getItem('ht_sid') ?? '{}').id).toBe(first.sessionId)

    document.title = '工具导航'
    fireEvent.click(screen.getByRole('link', { name: '去工具导航' }))
    await waitFor(() => expect(beacons).toHaveLength(2))
    document.title = '工具详情'
    fireEvent.click(screen.getByRole('link', { name: '去详情' }))
    await waitFor(() => expect(beacons).toHaveLength(3))
    document.title = '关于本站'
    fireEvent.click(screen.getByRole('link', { name: '去关于' }))
    await waitFor(() => expect(beacons).toHaveLength(4))

    const payloads = await readPayloads()
    expect(
      payloads.map((p) => [p.path, p.prevPath, p.referrer, p.title]),
    ).toEqual([
      ['/', '', '', '测试页'],
      ['/tools', '/', '', '工具导航'],
      ['/tools/t-1', '/tools', '', '工具详情'],
      ['/about', '/tools/t-1', '', '关于本站'],
    ])
    for (const payload of payloads) {
      expect(payload.visitorId).toBe(first.visitorId)
      expect(payload.sessionId).toBe(first.sessionId)
    }
  })

  it('StrictMode 开发态 effect 双执行时同一 pathname 只上报一次', async () => {
    renderTracker('/', { strict: true })
    await waitFor(() => expect(beacons).toHaveLength(1))
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(beacons).toHaveLength(1)
  })

  it('后台路径不上报，shouldTrackPath 排除后台、接口与上传路径', () => {
    renderTracker('/admin/tools')
    expect(beacons).toHaveLength(0)

    expect(shouldTrackPath('/')).toBe(true)
    expect(shouldTrackPath('/tools')).toBe(true)
    expect(shouldTrackPath('/tools/t-1')).toBe(true)
    expect(shouldTrackPath('/about')).toBe(true)

    expect(shouldTrackPath('/admin')).toBe(false)
    expect(shouldTrackPath('/admin/')).toBe(false)
    expect(shouldTrackPath('/admin/visits')).toBe(false)
    expect(shouldTrackPath('/api/visits')).toBe(false)
    expect(shouldTrackPath('/uploads/a.png')).toBe(false)
    expect(shouldTrackPath('//evil.example')).toBe(false)
    expect(shouldTrackPath('relative/path')).toBe(false)
  })

  it('sendBeacon 返回 false 时降级 fetch POST，keepalive 且失败时静默', async () => {
    beaconResult = false
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', fetchMock)
    renderTracker('/')

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(beacons).toHaveLength(1)
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/visits')
    expect(init).toMatchObject({ method: 'POST', keepalive: true, credentials: 'same-origin' })
    expect(JSON.parse(String(init.body))).toMatchObject({ path: '/', title: '测试页' })
  })

  it('不支持 sendBeacon 时走 fetch，网络失败不影响页面', async () => {
    removeBeacon()
    const fetchMock = vi.fn().mockRejectedValue(new Error('network down'))
    vi.stubGlobal('fetch', fetchMock)
    renderTracker('/about')

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(fetchMock.mock.calls[0][0]).toBe('/api/visits')
    expect(beacons).toHaveLength(0)
  })
})

describe('访客与会话标识', () => {
  it('getVisitorId 复用合法本地标识，非法值重建并写回', () => {
    const existing = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
    localStorage.setItem('ht_vid', existing)
    expect(getVisitorId()).toBe(existing)

    localStorage.setItem('ht_vid', 'too-short')
    const fixed = getVisitorId()
    expect(fixed).toMatch(/^[a-f0-9]{32}$/)
    expect(localStorage.getItem('ht_vid')).toBe(fixed)
    expect(getVisitorId()).toBe(fixed)
  })

  it('getSessionId 30 分钟滑动过期：活跃续期，超时后新建', () => {
    const t0 = 1_800_000_000_000
    const first = getSessionId(t0)
    expect(first).toMatch(/^[a-f0-9]{32}$/)
    expect(JSON.parse(sessionStorage.getItem('ht_sid') ?? '{}')).toEqual({ id: first, ts: t0 })

    const t1 = t0 + 29 * 60 * 1000
    expect(getSessionId(t1)).toBe(first)
    expect(JSON.parse(sessionStorage.getItem('ht_sid') ?? '{}').ts).toBe(t1)

    const t2 = t1 + 29 * 60 * 1000
    expect(getSessionId(t2)).toBe(first)

    const t3 = t2 + 31 * 60 * 1000
    const expired = getSessionId(t3)
    expect(expired).not.toBe(first)
    expect(JSON.parse(sessionStorage.getItem('ht_sid') ?? '{}')).toEqual({ id: expired, ts: t3 })
  })

  it('存储不可用（隐私模式）时回退为临时标识且不抛错', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })

    const a = getVisitorId()
    const b = getVisitorId()
    expect(a).toMatch(/^[a-f0-9]{32}$/)
    expect(b).toMatch(/^[a-f0-9]{32}$/)
    expect(a).not.toBe(b)

    const s1 = getSessionId(1000)
    const s2 = getSessionId(2000)
    expect(s1).toMatch(/^[a-f0-9]{32}$/)
    expect(s2).toMatch(/^[a-f0-9]{32}$/)
    expect(s1).not.toBe(s2)
  })
})
