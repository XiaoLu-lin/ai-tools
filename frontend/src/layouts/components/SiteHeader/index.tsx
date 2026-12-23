import { Search, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ThemeToggle } from '@/components'
import { useSearchDialog } from '@/hooks/useSearchDialog'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { PAGE_WIDTH } from '@/lib/layout'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { to: '/tools', label: '工具导航' },
  { to: '/about', label: '关于' },
]

export function SiteHeader() {
  const { settings } = useSiteSettings()
  const { openSearch } = useSearchDialog()
  const { pathname } = useLocation()
  const isHome = pathname === '/'
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pathname])

  // 首页顶部：透明悬浮在 Hero 渐变光晕之上；滚动后及其他页面：磨砂底
  const overHero = isHome && !scrolled

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b transition-[background-color,border-color] duration-200',
        overHero
          ? 'border-transparent bg-transparent'
          : 'border-border bg-background/85 backdrop-blur',
      )}
    >
      <div className={cn(PAGE_WIDTH, 'flex h-14 items-center justify-between gap-2')}>
        <Link to="/" className="flex min-w-0 items-center gap-2">
          {settings.iconUrl ? (
            <img src={settings.iconUrl} alt="" className="size-7 shrink-0 rounded-lg object-cover" />
          ) : (
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#2f6fb5] to-[#7c5cff] text-white">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
          )}
          <span className="truncate text-[15px] font-semibold text-foreground">{settings.name}</span>
        </Link>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={openSearch}
            aria-label="搜索工具"
            title="搜索工具（Ctrl+K）"
            className="mr-1 inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-border bg-card/60 px-2.5 text-xs text-text-3 transition-colors hover:border-ring/40 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none sm:w-44 sm:px-3 lg:w-56"
          >
            <Search className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden flex-1 truncate text-left sm:inline">搜索工具…</span>
            <span className="hidden shrink-0 items-center gap-0.5 sm:flex" aria-hidden="true">
              <kbd className="rounded border border-border bg-muted px-1 py-px font-sans text-[10px] leading-4">
                Ctrl
              </kbd>
              <kbd className="rounded border border-border bg-muted px-1 py-px font-sans text-[10px] leading-4">
                K
              </kbd>
            </span>
          </button>

          <nav className="flex items-center gap-0.5" aria-label="主导航">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'rounded-full px-2 py-1.5 text-xs transition-colors sm:px-3 sm:text-[13px]',
                    isActive
                      ? 'bg-muted font-medium text-foreground'
                      : 'text-text-2 hover:bg-muted/60 hover:text-foreground',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <ThemeToggle className="ml-0.5 sm:ml-1" />
        </div>
      </div>
    </header>
  )
}
