import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as adminVisitsApi from '@/api-services/modules/adminVisits'
import { AdminVisitsPage } from '@/pages/Admin/Visits'

vi.mock('@/api-services/modules/adminVisits', () => ({
  getOverview: vi.fn(),
  getRecords: vi.fn(),
  getStats: vi.fn(),
}))

const ok = (data: unknown) => ({ data: { success: true, data, alertMsg: '', statusCode: 200 } })

const TODAY = '2026-12-21'
const ITEM_COUNT = 20

const HINTS = {
  uv: '按匿名访客 ID 去重，同一访客在所选范围内只计一次',
  pv: '页面被打开的总次数，每次访问记一条流水',
  newVisitors: '首次访问本站的访客数（按匿名访客 ID 判断）',
  sessions: '30 分钟无新访问后重新计为新会话',
}

function makeDay(
  date: string,
  pv: number,
  uv: number,
  sessions = uv,
  newVisitors = uv,
): Htools.VisitDailyPoint {
  return { date, pv, uv, sessions, newVisitors }
}

function buildDays(count: number): Htools.VisitDailyPoint[] {
  const end = Date.UTC(2026, 11, 21)
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(end - (count - 1 - index) * 86400000).toISOString().slice(0, 10)
    return makeDay(date, 1 + (index % 4), 1 + (index % 2), 1 + (index % 3), 1)
  })
}

const SEVEN_DAYS: Htools.VisitDailyPoint[] = [
  makeDay('2026-12-15', 2, 1, 1, 1),
  makeDay('2026-12-16', 1, 1, 1, 0),
  makeDay('2026-12-17', 0, 0, 0, 0),
  makeDay('2026-12-18', 3, 2, 2, 1),
  makeDay('2026-12-19', 4, 3, 3, 2),
  makeDay('2026-12-20', 2, 2, 2, 1),
  makeDay('2026-12-21', 5, 3, 4, 2),
]

const THIRTY_DAYS = buildDays(30)

function makeOverview(
  range: Htools.VisitRange,
  patch: Partial<Htools.VisitOverview> = {},
): Htools.VisitOverview {
  const daily = range === '30d' ? THIRTY_DAYS : range === '7d' ? SEVEN_DAYS : [makeDay(TODAY, 5, 3, 4, 2)]
  return {
    range,
    timezone: 'Asia/Shanghai',
    today: TODAY,
    trackingEnabled: true,
    retentionDays: 180,
    ipMode: 'full',
    uv: 3,
    pv: 5,
    sessions: 4,
    newVisitors: 2,
    prev: { uv: 2, pv: 4, sessions: 3, newVisitors: 1 },
    daily,
    updatedAt: '2026-12-21T08:00:00.000Z',
    ...patch,
  }
}

function makeStats(range: Htools.VisitRange): Htools.VisitStats {
  return {
    range,
    sources: [
      { key: 'direct', pv: 3, uv: 2 },
      { key: 'internal', pv: 2, uv: 1 },
    ],
    pages: [
      { key: '/', pv: 2, uv: 1 },
      { key: '/tools', pv: 2, uv: 1 },
      { key: '/tools/chatgpt', pv: 1, uv: 1 },
    ],
    devices: [
      { key: 'desktop', pv: 3, uv: 2 },
      { key: 'mobile', pv: 2, uv: 1 },
    ],
    browsers: [
      { key: 'Chrome', pv: 4, uv: 2 },
      { key: 'Safari', pv: 1, uv: 1 },
    ],
    cities: [
      { key: '中国|江苏省|南京市', pv: 2, uv: 1 },
      { key: '中国|上海市|上海市', pv: 2, uv: 1 },
      { key: '', pv: 1, uv: 1 },
    ],
  }
}

const RECORDS: Htools.VisitRecord[] = [
  {
    id: 2,
    visitorId: 'abcdef1234567890abcdef1234567890',
    sessionId: 'session-0000-1111-2222',
    visitedAt: '2026-12-21T07:30:15.000Z',
    visitDate: TODAY,
    path: '/tools/chatgpt',
    title: 'ChatGPT · AI 工具导航',
    referrerHost: '127.0.0.1:5173',
    referrerPath: '/tools',
    source: 'internal',
    ip: '114.114.114.114',
    country: '中国',
    province: '江苏省',
    city: '南京市',
    isp: '南京新锋信息',
    deviceType: 'desktop',
    browser: 'Chrome',
    os: 'macOS',
    language: 'zh-CN',
    screen: '1440x900',
    timezone: 'Asia/Shanghai',
    userAgent: 'Mozilla/5.0 (Macintosh) Chrome/140.0',
    isNewVisitor: true,
  },
  {
    id: 1,
    visitorId: 'fedcba0987654321fedcba0987654321',
    sessionId: 'session-aaaa-bbbb-cccc',
    visitedAt: '2026-12-21T06:00:00.000Z',
    visitDate: TODAY,
    path: '/',
    title: 'AI 工具导航 · 首页',
    referrerHost: '',
    referrerPath: '',
    source: 'direct',
    ip: '240e:390:1:1::1',
    country: '中国',
    province: '上海市',
    city: '上海市',
    isp: '电信',
    deviceType: 'mobile',
    browser: 'Safari',
    os: 'iOS',
    language: 'zh-CN',
    screen: '390x844',
    timezone: 'Asia/Shanghai',
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Safari/604.1',
    isNewVisitor: false,
  },
]

function defaultRecordsImpl(params: adminVisitsApi.VisitRecordsParams = {}) {
  let items = RECORDS
  if (params.date && params.date !== TODAY) items = []
  if (params.device) items = items.filter((item) => item.deviceType === params.device)
  if (params.source) items = items.filter((item) => item.source === params.source)
  const q = (params.q ?? '').trim().toLowerCase()
  if (q) {
    items = items.filter((item) =>
      [
        item.path,
        item.title,
        item.ip,
        item.country,
        item.province,
        item.city,
        item.isp,
        item.browser,
        item.os,
        item.visitorId,
        item.referrerHost,
        item.source,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q),
    )
  }
  const limit = params.limit ?? ITEM_COUNT
  const page = params.page ?? 1
  const paged = items.slice((page - 1) * limit, page * limit)
  return ok({
    items: paged,
    total: items.length,
    page,
    limit,
    summary: {
      pv: items.length,
      uv: new Set(items.map((item) => item.visitorId)).size,
      newVisitors: items.filter((item) => item.isNewVisitor).length,
    },
  })
}

const mockedGetOverview = vi.mocked(adminVisitsApi.getOverview)
const mockedGetStats = vi.mocked(adminVisitsApi.getStats)
const mockedGetRecords = vi.mocked(adminVisitsApi.getRecords)

function cardByTitle(title: string): HTMLElement {
  const card = screen.getByTitle(title).closest('[data-slot="card"]')
  if (!card) throw new Error(`未找到卡片：${title}`)
  return card as HTMLElement
}

function cardByHeading(name: string): HTMLElement {
  const card = screen.getByRole('heading', { name }).closest('[data-slot="card"]')
  if (!card) throw new Error(`未找到卡片：${name}`)
  return card as HTMLElement
}

beforeEach(() => {
  mockedGetOverview.mockImplementation(async (range) => ok(makeOverview(range)) as never)
  mockedGetStats.mockImplementation(async (range) => ok(makeStats(range)) as never)
  mockedGetRecords.mockImplementation(async (params = {}) => defaultRecordsImpl(params) as never)
})

describe('后台访问统计页', () => {
  it('渲染概览指标与环比、趋势图、分布卡片及访客流水表格', async () => {
    render(<AdminVisitsPage />)

    expect(
      await screen.findByRole('heading', { level: 1, name: '访问统计' }),
    ).toBeTruthy()
    expect(document.title).toBe('访问统计 · 管理后台')
    expect(
      await screen.findByText('按 Asia/Shanghai 时区统计 · 今天 2026-12-21 · 数据保留 180 天'),
    ).toBeTruthy()

    // 概览卡片：数值与环比
    const uvCard = cardByTitle(HINTS.uv)
    expect(within(uvCard).getByText('独立访客 UV')).toBeTruthy()
    expect(within(uvCard).getByText('3')).toBeTruthy()
    expect(within(uvCard).getByText('+50%')).toBeTruthy()
    expect(within(uvCard).getByText('较上期')).toBeTruthy()

    const pvCard = cardByTitle(HINTS.pv)
    expect(within(pvCard).getByText('页面浏览 PV')).toBeTruthy()
    expect(within(pvCard).getByText('5')).toBeTruthy()
    expect(within(pvCard).getByText('+25%')).toBeTruthy()

    const newCard = cardByTitle(HINTS.newVisitors)
    expect(within(newCard).getByText('新访客')).toBeTruthy()
    expect(within(newCard).getByText('2')).toBeTruthy()
    expect(within(newCard).getByText('+100%')).toBeTruthy()

    const sessionCard = cardByTitle(HINTS.sessions)
    expect(within(sessionCard).getByText('会话数')).toBeTruthy()
    expect(within(sessionCard).getByText('4')).toBeTruthy()
    expect(within(sessionCard).getByText('+33%')).toBeTruthy()

    // 趋势图：今天单柱，悬停标题含各项指标
    const trendCard = cardByHeading('访问趋势')
    expect(within(trendCard).getByText('页面浏览 PV')).toBeTruthy()
    expect(within(trendCard).getByText('独立访客 UV')).toBeTruthy()
    expect(
      within(trendCard).getByTitle(/2026-12-21\s+PV 5 · UV 3 · 会话 4 · 新访客 2/),
    ).toBeTruthy()
    expect(within(trendCard).getByText('12-21')).toBeTruthy()

    // 分布卡片
    const sourceCard = cardByHeading('来源渠道')
    expect(within(sourceCard).getByText('直接访问').closest('li')?.textContent).toContain('3 / 2')
    expect(within(sourceCard).getByText('站内跳转').closest('li')?.textContent).toContain('2 / 1')

    const pagesCard = cardByHeading('热门页面')
    expect(within(pagesCard).getByText('/tools/chatgpt').closest('li')?.textContent).toContain(
      '1 / 1',
    )

    const deviceCard = cardByHeading('设备类型')
    expect(within(deviceCard).getByText('桌面端').closest('li')?.textContent).toContain('3 / 2')
    expect(within(deviceCard).getByText('移动端').closest('li')?.textContent).toContain('2 / 1')

    const browserCard = cardByHeading('浏览器')
    expect(within(browserCard).getByText('Chrome').closest('li')?.textContent).toContain('4 / 2')

    const cityCard = cardByHeading('热门城市')
    expect(
      within(cityCard).getByText('中国 · 江苏省 · 南京市').closest('li')?.textContent,
    ).toContain('2 / 1')
    expect(
      within(cityCard).getByText('中国 · 上海市').closest('li')?.textContent,
    ).toContain('2 / 1')
    expect(within(cityCard).getByText('未知').closest('li')?.textContent).toContain('1 / 1')

    // 访客流水：默认当日
    await screen.findByText('114.114.114.114')
    expect(mockedGetRecords).toHaveBeenCalledWith({
      date: TODAY,
      page: 1,
      limit: ITEM_COUNT,
      device: '',
      source: '',
      q: '',
    })
    expect(screen.getByText(/2026-12-21 · 共 2 次访问 · 2 位访客/)).toBeTruthy()

    const table = screen.getByRole('table')
    expect(within(table).getByText('15:30:15')).toBeTruthy()
    expect(within(table).getByText('14:00:00')).toBeTruthy()
    expect(within(table).getByText('#abcdef12')).toBeTruthy()
    expect(within(table).getByText('#fedcba09')).toBeTruthy()
    expect(within(table).getByText('新访客')).toBeTruthy()
    expect(within(table).getByText('中国 · 江苏省 · 南京市 · 南京新锋信息')).toBeTruthy()
    expect(within(table).getByText('中国 · 上海市 · 电信')).toBeTruthy()
    expect(within(table).getByText('Chrome · macOS')).toBeTruthy()
    expect(within(table).getByText('桌面端 · 1440×900 · zh-CN')).toBeTruthy()
    expect(within(table).getByText('Safari · iOS')).toBeTruthy()
    expect(within(table).getByText('移动端 · 390×844 · zh-CN')).toBeTruthy()
    expect(within(table).getByText('站内跳转')).toBeTruthy()
    expect(within(table).getByText('直接访问')).toBeTruthy()
    expect(within(table).getByText('/tools/chatgpt')).toBeTruthy()
    expect(within(table).getByText('ChatGPT · AI 工具导航')).toBeTruthy()
    expect(within(table).getByText('AI 工具导航 · 首页')).toBeTruthy()
    expect(within(table).getAllByText('/tools')).toHaveLength(1)
    // 悬停标题包含完整访客/会话/UA 信息
    expect(within(table).getAllByTitle(/访客 ID：abcdef1234567890abcdef1234567890/)).toHaveLength(2)
    expect(within(table).getAllByTitle(/User-Agent：Mozilla\/5\.0 \(Macintosh\) Chrome\/140\.0/)).toHaveLength(2)
    // 两行以内不出现分页
    expect(screen.queryByRole('navigation', { name: '分页' })).toBeNull()
  })

  it('搜索防抖过滤、无结果空态与清空筛选，日期切换加载历史流水', async () => {
    render(<AdminVisitsPage />)
    await screen.findByText('114.114.114.114')

    const searchInput = screen.getByLabelText('搜索访客流水') as HTMLInputElement
    fireEvent.change(searchInput, { target: { value: '南京' } })
    await waitFor(
      () =>
        expect(mockedGetRecords).toHaveBeenLastCalledWith(
          expect.objectContaining({ q: '南京', page: 1, date: TODAY }),
        ),
      { timeout: 2000 },
    )
    await waitFor(() => expect(screen.queryByText('240e:390:1:1::1')).toBeNull())
    expect(screen.getByText('114.114.114.114')).toBeTruthy()
    expect(screen.getByText(/2026-12-21 · 共 1 次访问 · 1 位访客/)).toBeTruthy()

    // 搜索无结果 → 筛选空态，提供清空筛选
    fireEvent.change(searchInput, { target: { value: '不存在的关键词' } })
    await screen.findByText('当天没有符合条件的访问记录', {}, { timeout: 2000 })
    fireEvent.click(screen.getByRole('button', { name: '清空筛选' }))
    await waitFor(() => expect(searchInput.value).toBe(''))
    await screen.findByText('114.114.114.114', {}, { timeout: 2000 })
    expect(mockedGetRecords).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: '', device: '', source: '' }),
    )

    // 清除按钮清空关键词
    fireEvent.change(searchInput, { target: { value: 'Chrome' } })
    expect(screen.getByRole('button', { name: '清除搜索' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '清除搜索' }))
    expect(searchInput.value).toBe('')
    await screen.findByText('114.114.114.114', {}, { timeout: 2000 })

    // 切换日期到无数据的昨天
    const dateInput = screen.getByLabelText('选择流水日期')
    fireEvent.change(dateInput, { target: { value: '2026-12-20' } })
    await waitFor(() =>
      expect(mockedGetRecords).toHaveBeenLastCalledWith(
        expect.objectContaining({ date: '2026-12-20', page: 1 }),
      ),
    )
    await screen.findByText('当天还没有访问记录')
    expect(screen.getByText(/2026-12-20 · 共 0 次访问 · 0 位访客/)).toBeTruthy()

    // 切回今天恢复流水
    fireEvent.change(dateInput, { target: { value: TODAY } })
    await screen.findByText('114.114.114.114')
    expect(screen.getByText(/2026-12-21 · 共 2 次访问 · 2 位访客/)).toBeTruthy()
  })

  it('流水分页：total 超过一页时渲染分页并切换页码', async () => {
    mockedGetRecords.mockImplementation(async (params = {}) => {
      const page = params.page ?? 1
      return ok({
        items: page === 2 ? [RECORDS[1]] : [RECORDS[0]],
        total: 25,
        page,
        limit: ITEM_COUNT,
        summary: { pv: 25, uv: 20, newVisitors: 3 },
      }) as never
    })
    render(<AdminVisitsPage />)

    const nav = await screen.findByRole('navigation', { name: '分页' })
    await waitFor(() => expect(within(nav).getByLabelText('第 1 页').getAttribute('aria-current')).toBe('page'))
    expect(screen.getByText(/共 25 次访问 · 20 位访客/)).toBeTruthy()
    expect(screen.getByText('114.114.114.114')).toBeTruthy()

    fireEvent.click(within(nav).getByRole('button', { name: '下一页' }))
    await waitFor(() =>
      expect(mockedGetRecords).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 })),
    )
    await screen.findByText('240e:390:1:1::1')
    expect(within(nav).getByLabelText('第 2 页').getAttribute('aria-current')).toBe('page')
    expect(within(nav).getByLabelText('上一页').hasAttribute('disabled')).toBe(false)
  })

  it('切换统计范围：重新加载概览与分布，趋势柱子数量与日期标签随范围变化', async () => {
    render(<AdminVisitsPage />)
    await screen.findByText('114.114.114.114')
    expect(
      screen.getAllByTitle(/PV \d+ · UV \d+ · 会话 \d+ · 新访客 \d+/),
    ).toHaveLength(1)

    const button7 = screen.getByRole('button', { name: '近 7 天' })
    fireEvent.click(button7)
    await waitFor(() => expect(mockedGetOverview).toHaveBeenLastCalledWith('7d'))
    expect(mockedGetStats).toHaveBeenLastCalledWith('7d')
    await waitFor(() =>
      expect(screen.getAllByTitle(/PV \d+ · UV \d+ · 会话 \d+ · 新访客 \d+/)).toHaveLength(7),
    )
    expect(button7.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: '今天' }).getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByText('12-15')).toBeTruthy()
    expect(screen.getByText('12-21')).toBeTruthy()
    expect(screen.getByText(/近 7 天 · 悬停柱状查看当日明细/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '近 30 天' }))
    await waitFor(() => expect(mockedGetOverview).toHaveBeenLastCalledWith('30d'))
    await waitFor(() =>
      expect(screen.getAllByTitle(/PV \d+ · UV \d+ · 会话 \d+ · 新访客 \d+/)).toHaveLength(30),
    )
    expect(screen.getByText('11-22')).toBeTruthy()
    expect(screen.getByText(/近 30 天 · 悬停柱状查看当日明细/)).toBeTruthy()
    // 流水区域不受范围切换影响
    expect(screen.getByText('114.114.114.114')).toBeTruthy()
  })

  it('环比文案：下降、持平与上期无访问', async () => {
    mockedGetOverview.mockImplementation(
      async (range) =>
        ok(
          makeOverview(range, {
            uv: 0,
            pv: 4,
            sessions: 2,
            newVisitors: 2,
            prev: { uv: 0, pv: 0, sessions: 4, newVisitors: 2 },
          }),
        ) as never,
    )
    render(<AdminVisitsPage />)

    const uvCard = await waitFor(() => cardByTitle(HINTS.uv))
    expect(within(uvCard).getByText('与上期持平')).toBeTruthy()
    expect(within(cardByTitle(HINTS.pv)).getByText('上期无访问')).toBeTruthy()
    expect(within(cardByTitle(HINTS.newVisitors)).getByText('与上期持平')).toBeTruthy()
    const sessionCard = cardByTitle(HINTS.sessions)
    expect(within(sessionCard).getByText('−50%')).toBeTruthy()
    expect(within(sessionCard).getByText('较上期')).toBeTruthy()
  })

  it('采集开关关闭时展示提示，历史数据照常渲染', async () => {
    mockedGetOverview.mockImplementation(
      async (range) => ok(makeOverview(range, { trackingEnabled: false })) as never,
    )
    render(<AdminVisitsPage />)

    await screen.findByText('访问统计采集已关闭')
    expect(
      screen.getByText(/HT_TRACK_ENABLED=false，前台不会写入新的访问流水/),
    ).toBeTruthy()
    expect(screen.getByTitle(HINTS.uv)).toBeTruthy()
    await screen.findByText('114.114.114.114')
  })

  it('概览加载失败显示重试，点击重新加载恢复', async () => {
    mockedGetOverview.mockRejectedValueOnce(new Error('boom'))
    render(<AdminVisitsPage />)

    await screen.findByText('加载失败，请稍后重试')
    fireEvent.click(screen.getByRole('button', { name: '重新加载' }))
    expect(await screen.findByTitle(HINTS.uv)).toBeTruthy()
    await screen.findByText('114.114.114.114')
  })

  it('流水加载失败显示重试，点击重新加载只重拉流水', async () => {
    mockedGetRecords.mockRejectedValueOnce(new Error('boom'))
    render(<AdminVisitsPage />)

    await screen.findByText('加载失败，请稍后重试')
    expect(screen.getByTitle(HINTS.uv)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '重新加载' }))
    await screen.findByText('114.114.114.114')
  })

  it('点击刷新重新拉取概览、分布与流水，刷新期间保留已有数据', async () => {
    render(<AdminVisitsPage />)
    await screen.findByText('114.114.114.114')

    const overviewCalls = mockedGetOverview.mock.calls.length
    const statsCalls = mockedGetStats.mock.calls.length
    const recordsCalls = mockedGetRecords.mock.calls.length

    fireEvent.click(screen.getByRole('button', { name: '刷新' }))
    expect(screen.getByText('114.114.114.114')).toBeTruthy()

    await waitFor(() => {
      expect(mockedGetOverview.mock.calls.length).toBe(overviewCalls + 1)
      expect(mockedGetStats.mock.calls.length).toBe(statsCalls + 1)
      expect(mockedGetRecords.mock.calls.length).toBe(recordsCalls + 1)
    })
    expect(screen.getByText('114.114.114.114')).toBeTruthy()
  })
})
