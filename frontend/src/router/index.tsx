import {
  createBrowserRouter,
  Navigate,
  Outlet,
  useLocation,
  type RouteObject,
} from 'react-router-dom'
import { Button, Spinner } from '@/components'
import { useAuth } from '@/hooks/useAuth'
import { AdminLayout } from '@/layouts/AdminLayout'
import { AppLayout } from '@/layouts/AppLayout'
import { AboutPage } from '@/pages/About'
import { AdminCategoriesPage } from '@/pages/Admin/Categories'
import { AdminLoginPage } from '@/pages/Admin/Login'
import { AdminSettingsPage } from '@/pages/Admin/Settings'
import { AdminToolFormPage } from '@/pages/Admin/ToolForm'
import { AdminToolsPage } from '@/pages/Admin/Tools'
import { AdminVisitsPage } from '@/pages/Admin/Visits'
import { HomePage } from '@/pages/Home'
import { NotFoundPage } from '@/pages/NotFound'
import { ToolDetailPage } from '@/pages/ToolDetail'
import { ToolsPage } from '@/pages/Tools'

function GateStatus({
  text,
  offline,
  onRetry,
}: {
  text: string
  offline?: boolean
  onRetry?: () => void
}) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 px-6 py-24 text-center">
      {offline ? (
        <>
          <p className="text-sm text-destructive">{text}</p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            重试
          </Button>
        </>
      ) : (
        <>
          <Spinner className="size-5 text-ring" />
          <p className="text-sm text-text-2">{text}</p>
        </>
      )}
    </div>
  )
}

function resolveRedirectTarget(from: unknown): string {
  return typeof from === 'string' &&
    from.startsWith('/admin') &&
    !from.startsWith('/admin/login')
    ? from
    : '/admin/tools'
}

/** 需要登录的后台路由：恢复登录态期间等待；未登录跳登录页并记录来源地址。 */
function RequireAuth() {
  const { user, loading, offline, retry } = useAuth()
  const location = useLocation()

  if (loading) {
    return offline ? (
      <GateStatus text="无法连接服务器，请检查网络后重试" offline onRetry={retry} />
    ) : (
      <GateStatus text="正在验证登录状态…" />
    )
  }
  if (!user) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    )
  }
  return <Outlet />
}

/** 仅未登录可访问（登录页）：已登录则回到来源页或工具管理。 */
function RequireGuest() {
  const { user, loading, offline, retry } = useAuth()
  const location = useLocation()

  if (loading) {
    return offline ? (
      <GateStatus text="无法连接服务器，请检查网络后重试" offline onRetry={retry} />
    ) : (
      <GateStatus text="正在验证登录状态…" />
    )
  }
  if (user) {
    const from = (location.state as { from?: unknown } | null)?.from
    return <Navigate to={resolveRedirectTarget(from)} replace />
  }
  return <Outlet />
}

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'tools', element: <ToolsPage /> },
      { path: 'tools/:id', element: <ToolDetailPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/admin/login',
    element: <RequireGuest />,
    children: [{ index: true, element: <AdminLoginPage /> }],
  },
  {
    path: '/admin',
    element: <RequireAuth />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <Navigate to="/admin/tools" replace /> },
          { path: 'visits', element: <AdminVisitsPage /> },
          { path: 'tools', element: <AdminToolsPage /> },
          { path: 'tools/new', element: <AdminToolFormPage /> },
          { path: 'tools/:id/edit', element: <AdminToolFormPage /> },
          { path: 'categories', element: <AdminCategoriesPage /> },
          { path: 'settings', element: <AdminSettingsPage /> },
          { path: '*', element: <Navigate to="/admin/tools" replace /> },
        ],
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
