import { render, screen } from '@testing-library/react'
import { AxiosError } from 'axios'
import type { ReactElement } from 'react'
import { createMemoryRouter, RouterProvider, type InitialEntry } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as adminCategoriesApi from '@/api-services/modules/adminCategories'
import * as adminToolsApi from '@/api-services/modules/adminTools'
import * as authApi from '@/api-services/modules/auth'
import { AuthProvider } from '@/hooks/useAuth'
import { ThemeProvider } from '@/hooks/useTheme'
import { routes } from '@/router'

vi.mock('@/api-services/modules/auth', () => ({
  login: vi.fn(),
  logout: vi.fn(),
  me: vi.fn(),
}))
vi.mock('@/api-services/modules/adminTools', () => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}))
vi.mock('@/api-services/modules/adminCategories', () => ({
  list: vi.fn(),
  save: vi.fn(),
}))

const ok = (data: unknown) => ({ data: { success: true, data, alertMsg: '', statusCode: 200 } })

function unauthorizedError(): AxiosError {
  const error = new AxiosError('Unauthorized', 'ERR_BAD_REQUEST')
  ;(error as { response?: unknown }).response = { status: 401 }
  return error
}

const mockedMe = vi.mocked(authApi.me)
const mockedToolsList = vi.mocked(adminToolsApi.list)
const mockedCategoriesList = vi.mocked(adminCategoriesApi.list)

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
  mockedCategoriesList.mockResolvedValue(
    ok({ items: [] }) as never,
  )
  mockedToolsList.mockResolvedValue(
    ok({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
      hasMore: false,
      stats: { tools: 0, categories: 0 },
    }) as never,
  )
})

describe('后台路由守卫', () => {
  it('未登录访问 /admin/tools 跳转到登录页', async () => {
    mockedMe.mockRejectedValue(unauthorizedError())
    const router = renderAt('/admin/tools')
    expect(await screen.findByText('请输入管理员密码登录')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/admin/login')
  })

  it('未登录访问 /admin 跳转到登录页', async () => {
    mockedMe.mockRejectedValue(unauthorizedError())
    const router = renderAt('/admin')
    expect(await screen.findByText('请输入管理员密码登录')).toBeTruthy()
    expect(router.state.location.pathname).toBe('/admin/login')
  })

  it('已登录访问登录页跳转到工具管理', async () => {
    mockedMe.mockResolvedValue(
      ok({ authenticated: true, expiresAt: Math.floor(Date.now() / 1000) + 3600 }) as never,
    )
    const router = renderAt('/admin/login')
    expect(await screen.findByRole('heading', { name: '工具管理' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/admin/tools')
  })

  it('已登录访问登录页时回到来源页面', async () => {
    mockedMe.mockResolvedValue(
      ok({ authenticated: true, expiresAt: Math.floor(Date.now() / 1000) + 3600 }) as never,
    )
    const router = renderAt({ pathname: '/admin/login', state: { from: '/admin/categories' } })
    expect(await screen.findByRole('heading', { name: '分类与图标' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/admin/categories')
  })

  it('已登录可直接访问后台页面', async () => {
    mockedMe.mockResolvedValue(
      ok({ authenticated: true, expiresAt: Math.floor(Date.now() / 1000) + 3600 }) as never,
    )
    const router = renderAt('/admin/categories')
    expect(await screen.findByRole('heading', { name: '分类与图标' })).toBeTruthy()
    expect(router.state.location.pathname).toBe('/admin/categories')
  })
})
