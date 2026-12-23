import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { AxiosError } from 'axios'
import type { ReactElement } from 'react'
import { createMemoryRouter, RouterProvider, type InitialEntry } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as authApi from '@/api-services/modules/auth'
import * as publicApi from '@/api-services/modules/public'
import { AuthProvider } from '@/hooks/useAuth'
import { ThemeProvider } from '@/hooks/useTheme'
import { DEFAULT_SITE_SETTINGS } from '@/lib/defaults'
import { routes } from '@/router'

vi.mock('@/api-services/modules/auth', () => ({
  login: vi.fn(),
  logout: vi.fn(),
  me: vi.fn(),
}))
vi.mock('@/api-services/modules/public', () => ({
  getSiteSettings: vi.fn(),
  getCategories: vi.fn(),
  getTools: vi.fn(),
  getTool: vi.fn(),
}))

const ok = (data: unknown) => ({ data: { success: true, data, alertMsg: '', statusCode: 200 } })

function unauthorizedError(): AxiosError {
  const error = new AxiosError('Unauthorized', 'ERR_BAD_REQUEST')
  ;(error as { response?: unknown }).response = { status: 401 }
  return error
}

const CATEGORIES: Htools.PublicCategory[] = [
  { slug: 'AI Tools', label: 'AI 工具', icon: { type: 'lucide', value: 'bot' }, count: 2 },
  {
    slug: 'Developer Tools',
    label: '开发者工具',
    icon: { type: 'lucide', value: 'terminal' },
    count: 1,
  },
]

const CHATGPT_CONTENT = [
  '## 功能亮点',
  '',
  '- **对话式交互**：像聊天一样提问',
  '- 支持多轮上下文',
  '',
  '### 快速开始',
  '',
  '1. 打开官网并注册账号',
  '2. 输入你的问题',
  '',
  '```ts',
  'const answer = 42',
  'console.log(answer)',
  '```',
  '',
  '| 版本 | 说明 |',
  '| --- | --- |',
  '| Plus | 付费版 |',
  '',
  '更多资料见 [OpenAI 文档](https://platform.openai.com/docs)。',
  '',
  "<script>alert('xss')</script>",
].join('\n')

const TOOLS: Htools.Tool[] = [
  {
    id: 't-chatgpt',
    name: 'ChatGPT',
    description: '对话式 AI 助手',
    url: 'https://chat.openai.com',
    demoUrl: '',
    image: '',
    category: 'AI Tools',
    tags: ['对话'],
    githubLanguage: '',
    githubLicense: '',
    featured: true,
    content: CHATGPT_CONTENT,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 't-cursor',
    name: 'Cursor',
    description: '内置 AI 能力的代码编辑器',
    url: 'https://cursor.com',
    demoUrl: '',
    image: '',
    category: 'Developer Tools',
    tags: ['编辑器', '编程'],
    githubLanguage: 'TypeScript',
    githubLicense: 'MIT',
    featured: true,
    content: '',
    createdAt: '2026-12-03T00:00:00.000Z',
    updatedAt: '2026-12-03T00:00:00.000Z',
  },
  {
    id: 't-perplexity',
    name: 'Perplexity',
    description: 'AI 搜索引擎',
    url: 'https://www.perplexity.ai',
    demoUrl: '',
    image: '',
    category: 'AI Tools',
    tags: ['搜索'],
    githubLanguage: '',
    githubLicense: '',
    featured: false,
    content: '',
    createdAt: '2026-12-02T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
  },
]

const mockedMe = vi.mocked(authApi.me)
const mockedGetSiteSettings = vi.mocked(publicApi.getSiteSettings)
const mockedGetCategories = vi.mocked(publicApi.getCategories)
const mockedGetTools = vi.mocked(publicApi.getTools)
const mockedGetTool = vi.mocked(publicApi.getTool)

function renderAt(initialEntry: InitialEntry) {
  const router = createMemoryRouter(routes, { initialEntries: [initialEntry] })
  const ui: ReactElement = (
    <ThemeProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </ThemeProvider>
  )
  render(ui)
  return router
}

beforeEach(() => {
  mockedMe.mockRejectedValue(unauthorizedError())
  mockedGetSiteSettings.mockResolvedValue(ok(DEFAULT_SITE_SETTINGS) as never)
  mockedGetCategories.mockResolvedValue(ok(CATEGORIES) as never)
  mockedGetTool.mockImplementation(async (id: string) => {
    const tool = TOOLS.find((item) => item.id === id) ?? TOOLS[0]
    // 与真实后端一致：列表/相关工具不带正文
    const related = TOOLS.filter((item) => item.category === tool.category && item.id !== tool.id).map(
      (item) => ({ ...item, content: '' }),
    )
    return ok({ tool, related }) as never
  })
  mockedGetTools.mockImplementation(async (params: publicApi.ToolsQueryParams = {}) => {
    const q = (params.q ?? '').trim().toLowerCase()
    let items = TOOLS
    if (params.category) items = items.filter((item) => item.category === params.category)
    if (params.featured === '1') items = items.filter((item) => item.featured)
    if (q) {
      items = items.filter((item) =>
        [item.name, item.description, ...item.tags].join(' ').toLowerCase().includes(q),
      )
    }
    return ok({
      // 列表接口不返回 Markdown 正文
      items: items.slice(0, params.limit ?? 12).map((item) => ({ ...item, content: '' })),
      total: items.length,
      page: params.page ?? 1,
      limit: params.limit ?? 12,
      hasMore: false,
      stats: { tools: TOOLS.length, categories: CATEGORIES.length },
    }) as never
  })
})

describe('首页与顶栏搜索', () => {
  it('默认进入首页：Hero、预览窗口、分类、功能区、精选轮播、最近收录与 FAQ 齐全，无搜索输入框、无文章入口', async () => {
    renderAt('/')

    const title = await screen.findByRole('heading', { level: 1 })
    expect(title.textContent).toContain('发现好用的')
    expect(title.textContent).toContain('AI 工具')

    // 主导航只有 工具导航 / 关于；首页入口由左上角 Logo 承担
    const nav = screen.getByRole('navigation', { name: '主导航' })
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['工具导航', '/tools'],
      ['关于', '/about'],
    ])
    expect(screen.queryAllByRole('link', { name: /文章/ })).toHaveLength(0)
    expect(screen.queryByText(/文章/)).toBeNull()

    // 前台不暴露后台入口：顶栏无后台链接，页面无「后台管理」字样；Logo 返回首页
    const banner = screen.getByRole('banner')
    expect(banner.querySelector('a[href="/"]')).toBeTruthy()
    expect(banner.querySelector('a[href^="/admin"]')).toBeNull()
    expect(within(banner).queryByRole('link', { name: /后台/ })).toBeNull()
    expect(screen.queryByText(/后台/)).toBeNull()

    // 页面正文没有搜索输入框（搜索统一收进顶栏与 Ctrl+K 面板）
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryAllByPlaceholderText(/搜索/)).toHaveLength(0)

    // Hero：统计胶囊、CTA、快捷搜索入口
    expect(
      await screen.findByRole('link', { name: /已收录 3 个工具 · 覆盖 2 个分类/ }),
    ).toBeTruthy()
    const browseLinks = screen.getAllByRole('link', { name: /浏览全部工具/ })
    expect(browseLinks).toHaveLength(1)
    expect(browseLinks[0].getAttribute('href')).toBe('/tools')
    const aboutLinks = screen.getAllByRole('link', { name: '关于本站' })
    expect(aboutLinks).toHaveLength(1)
    expect(aboutLinks[0].getAttribute('href')).toBe('/about')
    expect(screen.getByRole('button', { name: /快捷搜索/ })).toBeTruthy()

    // Hero 预览窗口：展示站点名、最新工具卡片与真实分类
    const previewButton = screen.getByRole('button', { name: /搜索工具…/ })
    const preview = previewButton.closest('.home-rise') as HTMLElement
    expect(preview).toBeTruthy()
    expect(within(preview).getByText('AI 工具导航 / tools')).toBeTruthy()
    expect(within(preview).getByText('最新收录')).toBeTruthy()
    const previewHrefs = within(preview)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
    expect(previewHrefs).toContain('/tools/t-chatgpt')
    expect(previewHrefs).toContain('/tools/t-cursor')
    expect(previewHrefs).toContain('/tools/t-perplexity')
    expect(previewHrefs).toContain('/tools?category=AI%20Tools')

    // 分类跑马灯（分类不足 4 个时退化为静态网格）
    const categoryRegion = screen.getByRole('region', { name: '工具分类' })
    expect(within(categoryRegion).getByRole('heading', { name: '按分类浏览' })).toBeTruthy()
    expect(
      within(categoryRegion)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/tools?category=AI%20Tools', '/tools?category=Developer%20Tools'])

    // 受众区与功能 Bento
    expect(screen.getByRole('heading', { name: '为发现好工具的人而建' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '独立开发者' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '产品与设计' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '效率探索者' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '一个站点，覆盖发现、筛选与搜索' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '精选工具库' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '清晰的分类与图标' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '深色模式' })).toBeTruthy()

    // 精选轮播：只包含 featured 的工具
    expect(await screen.findByRole('heading', { name: '精选工具' })).toBeTruthy()
    const carousel = await screen.findByRole('region', { name: '精选工具轮播' })
    expect(
      Array.from(carousel.querySelectorAll('article h3')).map((node) => node.textContent),
    ).toEqual(['ChatGPT', 'Cursor'])
    expect(within(carousel).queryByText(/Perplexity/)).toBeNull()
    expect(within(carousel).getByText('1 / 2')).toBeTruthy()

    // 最近收录：展示全部最新工具与「探索全部工具」入口
    const latestHeading = screen.getByRole('heading', { name: '最近收录' })
    const latestSection = latestHeading.closest('section') as HTMLElement
    expect(within(latestSection).getByText('ChatGPT')).toBeTruthy()
    expect(within(latestSection).getByText('Cursor')).toBeTruthy()
    expect(within(latestSection).getByText('Perplexity')).toBeTruthy()
    const latestHrefs = within(latestSection)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
    expect(latestHrefs).toContain('/tools/t-chatgpt')
    expect(latestHrefs).toContain('/tools/t-cursor')
    expect(latestHrefs).toContain('/tools/t-perplexity')
    expect(latestHrefs).toContain('/tools')

    // 首页不再展示「常见问题」与底部 CTA 区块
    expect(screen.queryByRole('region', { name: '常见问题' })).toBeNull()
    expect(screen.queryByRole('heading', { name: '常见问题' })).toBeNull()
    expect(screen.queryByRole('heading', { name: '准备好发现下一款好工具了吗？' })).toBeNull()
    expect(screen.queryByText(/现在就浏览全部工具，或者先了解这个站点/)).toBeNull()
    expect(document.querySelector('details')).toBeNull()
  })

  it('精选轮播：前后按钮、指示点、键盘方向键可切换，非激活 slide 不可聚焦', async () => {
    renderAt('/')
    const carousel = await screen.findByRole('region', { name: '精选工具轮播' })
    const firstDot = within(carousel).getByRole('button', { name: '切换到第 1 个精选工具' })
    const secondDot = within(carousel).getByRole('button', { name: '切换到第 2 个精选工具' })
    const slides = carousel.querySelectorAll('article')
    expect(slides).toHaveLength(2)

    expect(firstDot.getAttribute('aria-current')).toBe('true')
    expect(secondDot.getAttribute('aria-current')).toBeNull()
    expect(slides[0].hasAttribute('inert')).toBe(false)
    expect(slides[1].hasAttribute('inert')).toBe(true)
    expect(within(carousel).getByText('1 / 2')).toBeTruthy()

    fireEvent.click(within(carousel).getByRole('button', { name: '下一个精选工具' }))
    expect(within(carousel).getByText('2 / 2')).toBeTruthy()
    expect(secondDot.getAttribute('aria-current')).toBe('true')
    expect(firstDot.getAttribute('aria-current')).toBeNull()
    expect(slides[0].hasAttribute('inert')).toBe(true)
    expect(slides[1].hasAttribute('inert')).toBe(false)

    fireEvent.click(within(carousel).getByRole('button', { name: '上一个精选工具' }))
    expect(within(carousel).getByText('1 / 2')).toBeTruthy()

    fireEvent.click(secondDot)
    expect(within(carousel).getByText('2 / 2')).toBeTruthy()
    fireEvent.click(firstDot)
    expect(within(carousel).getByText('1 / 2')).toBeTruthy()

    fireEvent.keyDown(carousel, { key: 'ArrowRight' })
    expect(within(carousel).getByText('2 / 2')).toBeTruthy()
    fireEvent.keyDown(carousel, { key: 'ArrowLeft' })
    expect(within(carousel).getByText('1 / 2')).toBeTruthy()
    // 从第一个继续往左切，循环到最后一个
    fireEvent.keyDown(carousel, { key: 'ArrowLeft' })
    expect(within(carousel).getByText('2 / 2')).toBeTruthy()
  })

  it('预览窗口搜索按钮与 Hero 快捷搜索入口都能打开搜索面板', async () => {
    renderAt('/')
    await screen.findByRole('region', { name: '精选工具轮播' })

    fireEvent.click(screen.getByRole('button', { name: /搜索工具…/ }))
    const input = await screen.findByRole('combobox', { name: '搜索工具' })
    fireEvent.keyDown(input, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('combobox')).toBeNull())

    fireEvent.click(screen.getByRole('button', { name: /快捷搜索/ }))
    expect(await screen.findByRole('combobox', { name: '搜索工具' })).toBeTruthy()
  })

  it('/tools 工具导航页：展示全部工具，点击分类可筛选', async () => {
    const router = renderAt('/tools')

    expect(await screen.findByRole('heading', { level: 1, name: '工具导航' })).toBeTruthy()
    expect(await screen.findByText('ChatGPT')).toBeTruthy()
    expect(screen.getByText('Perplexity')).toBeTruthy()
    // 工具导航页不再有搜索框（仅保留排序下拉）
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryAllByPlaceholderText(/搜索/)).toHaveLength(0)

    const devChip = await screen.findByRole('button', { name: /开发者工具/ })
    fireEvent.click(devChip)

    await waitFor(() =>
      expect(router.state.location.search).toBe('?category=Developer+Tools'),
    )
    await waitFor(() => expect(screen.queryByText('ChatGPT')).toBeNull())
    expect(screen.getByText('Cursor')).toBeTruthy()
    expect(devChip.getAttribute('aria-pressed')).toBe('true')
  })

  it('顶栏搜索：Ctrl+K 打开，防抖过滤、空态提示、方向键选择回车跳转详情', async () => {
    const router = renderAt('/')
    await screen.findByRole('region', { name: '精选工具轮播' })

    // Ctrl+K 打开命令面板
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    const input = await screen.findByRole('combobox', { name: '搜索工具' })
    const listbox = screen.getByRole('listbox', { name: '搜索结果' })
    await waitFor(() => expect(within(listbox).getAllByRole('option')).toHaveLength(3))
    expect(within(listbox).getByText('全部工具')).toBeTruthy()
    expect(within(listbox).getAllByRole('option')[0].getAttribute('aria-selected')).toBe('true')

    // 输入关键词（250ms 防抖）
    fireEvent.change(input, { target: { value: 'cursor' } })
    await waitFor(
      () => expect(within(listbox).getByText('搜索结果 · 共 1 个')).toBeTruthy(),
      { timeout: 2000 },
    )
    const filtered = within(listbox).getAllByRole('option')
    expect(filtered).toHaveLength(1)
    expect(filtered[0].textContent).toContain('Cursor')

    // 无结果空态
    fireEvent.change(input, { target: { value: 'zzzz' } })
    await waitFor(
      () => expect(within(listbox).getByText('没有找到与「zzzz」相关的工具')).toBeTruthy(),
      { timeout: 2000 },
    )

    // Esc 关闭并清空关键词
    fireEvent.keyDown(input, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('combobox')).toBeNull())

    // 点击顶栏搜索按钮重新打开
    fireEvent.click(screen.getByRole('button', { name: '搜索工具' }))
    const reopened = await screen.findByRole('combobox', { name: '搜索工具' })
    expect((reopened as HTMLInputElement).value).toBe('')
    const reopenedList = screen.getByRole('listbox', { name: '搜索结果' })
    await waitFor(() => expect(within(reopenedList).getAllByRole('option')).toHaveLength(3))

    // ArrowDown 选中第二项后回车，跳转到工具详情
    fireEvent.keyDown(reopened, { key: 'ArrowDown' })
    expect(within(reopenedList).getAllByRole('option')[1].getAttribute('aria-selected')).toBe(
      'true',
    )
    fireEvent.keyDown(reopened, { key: 'Enter' })

    await waitFor(() => expect(router.state.location.pathname).toBe('/tools/t-cursor'))
    await waitFor(() => expect(screen.queryByRole('combobox')).toBeNull())
    expect(await screen.findByRole('heading', { level: 1, name: 'Cursor' })).toBeTruthy()
  })

  it('工具详情页：Markdown 详细介绍渲染为富文本并过滤危险 HTML，无正文时回退为信息卡片', async () => {
    const router = renderAt('/tools/t-chatgpt')
    expect(await screen.findByRole('heading', { level: 1, name: 'ChatGPT' })).toBeTruthy()

    const md = await screen.findByRole('region', { name: '详细介绍' })
    expect(within(md).getByRole('heading', { level: 2, name: '功能亮点' })).toBeTruthy()
    expect(within(md).getByRole('heading', { level: 3, name: '快速开始' })).toBeTruthy()
    expect(within(md).getByText('对话式交互', { selector: 'strong' })).toBeTruthy()
    expect(within(md).getAllByRole('listitem')).toHaveLength(4)
    expect(md.querySelector('pre code')?.textContent).toContain('const answer = 42')
    expect(within(md).getByRole('table')).toBeTruthy()
    expect(within(md).getByRole('columnheader', { name: '版本' })).toBeTruthy()
    expect(within(md).getByRole('cell', { name: 'Plus' })).toBeTruthy()
    const docLink = within(md).getByRole('link', { name: 'OpenAI 文档' })
    expect(docLink.getAttribute('href')).toBe('https://platform.openai.com/docs')
    expect(docLink.getAttribute('target')).toBe('_blank')
    expect(md.querySelector('script')).toBeNull()
    expect(md.innerHTML).not.toContain('alert(')

    // 侧栏工具信息
    expect(screen.getByRole('heading', { name: '工具信息' })).toBeTruthy()
    expect(screen.getByText('chat.openai.com')).toBeTruthy()

    // 吸顶面包屑：始终可点回上级；滚动后面包屑吸顶
    const breadcrumb = screen.getByRole('navigation', { name: '面包屑' })
    expect(within(breadcrumb).getByRole('link', { name: '首页' }).getAttribute('href')).toBe('/')
    expect(within(breadcrumb).getByRole('link', { name: '工具导航' }).getAttribute('href')).toBe(
      '/tools',
    )
    expect(within(breadcrumb).getByRole('link', { name: 'AI 工具' }).getAttribute('href')).toBe(
      '/tools?category=AI%20Tools',
    )
    expect(within(breadcrumb).getByText('ChatGPT').getAttribute('aria-current')).toBe('page')

    // 回到顶部：滚动到一定距离后才出现，点击平滑滚回顶部
    const backToTop = screen.getByLabelText('回到顶部')
    expect(backToTop.getAttribute('aria-hidden')).toBe('true')
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    Object.defineProperty(window, 'scrollY', { value: 800, configurable: true, writable: true })
    fireEvent.scroll(window)
    expect(backToTop.getAttribute('aria-hidden')).toBeNull()
    expect(screen.getByRole('button', { name: '回到顶部' })).toBe(backToTop)
    fireEvent.click(backToTop)
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
    scrollToSpy.mockRestore()
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true, writable: true })

    // 没有任何正文的工具：不渲染「详细介绍」，回退为信息卡片
    await act(async () => {
      await router.navigate('/tools/t-cursor')
    })
    expect(await screen.findByRole('heading', { level: 1, name: 'Cursor' })).toBeTruthy()
    expect(screen.queryByRole('region', { name: '详细介绍' })).toBeNull()
    expect(screen.getByRole('heading', { name: '工具信息' })).toBeTruthy()
    expect(screen.getAllByText('TypeScript').length).toBeGreaterThan(0)
    const backLinks = screen.getAllByRole('link', { name: '返回工具导航' })
    expect(backLinks.length).toBeGreaterThanOrEqual(2)
    for (const link of backLinks) {
      expect(link.getAttribute('href')).toBe('/tools')
    }
  })

  it('已移除的文章路由 /articles 显示 404 页面', async () => {
    renderAt('/articles')
    expect(await screen.findByRole('heading', { name: '页面不存在' })).toBeTruthy()
  })
})
