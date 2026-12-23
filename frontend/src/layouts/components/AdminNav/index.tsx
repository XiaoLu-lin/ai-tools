import { BarChart3, ExternalLink, LayoutGrid, LogOut, Settings, Wrench } from 'lucide-react'
import { useState, type ComponentType } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { ThemeToggle, toast } from '@/components'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'

const NAV_ITEMS: { to: string; label: string; icon: ComponentType<{ className?: string }> }[] = [
  { to: '/admin/visits', label: '访问统计', icon: BarChart3 },
  { to: '/admin/tools', label: '工具管理', icon: Wrench },
  { to: '/admin/categories', label: '分类与图标', icon: LayoutGrid },
  { to: '/admin/settings', label: '站点设置', icon: Settings },
]

export function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await signOut()
      toast.success('已退出登录')
      navigate('/admin/login', { replace: true })
    } catch {
      // 请求层已提示
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center gap-2 border-b border-border px-4">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#2f6fb5] to-[#7c5cff] text-white">
          <Settings className="size-4" aria-hidden="true" />
        </span>
        <span className="text-sm font-semibold">管理后台</span>
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="后台导航">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] transition-colors',
                isActive
                  ? 'bg-muted font-medium text-foreground'
                  : 'text-text-2 hover:bg-muted/60 hover:text-foreground',
              )
            }
          >
            <Icon className="size-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="flex flex-col gap-1 border-t border-border p-3">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] text-text-2 transition-colors hover:bg-muted/60 hover:text-foreground"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
          查看前台
        </Link>
        <button
          type="button"
          disabled={signingOut}
          onClick={handleSignOut}
          className="flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-left text-[13px] text-text-2 transition-colors hover:bg-muted/60 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          <LogOut className="size-4" aria-hidden="true" />
          {signingOut ? '正在退出…' : '退出登录'}
        </button>
        <div className="mt-1 flex items-center justify-between px-3 pt-1 text-xs text-text-3">
          <span>主题</span>
          <ThemeToggle variant="outline" className="size-7" />
        </div>
      </div>
    </div>
  )
}
