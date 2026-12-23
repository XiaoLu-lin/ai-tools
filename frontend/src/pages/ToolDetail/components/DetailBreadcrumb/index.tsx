import { ArrowLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PAGE_WIDTH } from '@/lib/layout'
import { cn } from '@/lib/utils'

interface DetailBreadcrumbProps {
  name: string
  categorySlug: string
  categoryLabel: string
  linked: boolean
}

/** 吸顶面包屑：滚动后浮在主导航下方并加磨砂底，随时可点回上级 */
export function DetailBreadcrumb({
  name,
  categorySlug,
  categoryLabel,
  linked,
}: DetailBreadcrumbProps) {
  const [stuck, setStuck] = useState(false)

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div
      className={cn(
        'sticky top-[57px] z-30 mt-2 border-b transition-[background-color,border-color,box-shadow] duration-200 sm:mt-3',
        stuck
          ? 'border-border bg-background/85 shadow-[0_12px_28px_-22px_rgba(15,23,42,0.55)] backdrop-blur-md'
          : 'border-transparent bg-transparent',
      )}
    >
      <div className={cn(PAGE_WIDTH, 'flex h-11 items-center justify-between gap-3')}>
        <nav className="flex min-w-0 items-center gap-1.5 text-xs text-text-3" aria-label="面包屑">
          <Link to="/" className="shrink-0 whitespace-nowrap transition-colors hover:text-foreground">
            首页
          </Link>
          <span aria-hidden="true" className="shrink-0">
            /
          </span>
          <Link
            to="/tools"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-foreground"
          >
            工具导航
          </Link>
          <span aria-hidden="true" className="shrink-0">
            /
          </span>
          {linked ? (
            <Link
              to={`/tools?category=${encodeURIComponent(categorySlug)}`}
              className="shrink-0 whitespace-nowrap transition-colors hover:text-foreground"
            >
              {categoryLabel}
            </Link>
          ) : (
            <span className="shrink-0 whitespace-nowrap">{categoryLabel}</span>
          )}
          <span aria-hidden="true" className="shrink-0">
            /
          </span>
          <span className="truncate font-medium text-text-2" aria-current="page">
            {name}
          </span>
        </nav>
        <Link
          to="/tools"
          className="hidden shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs text-text-2 transition-colors hover:bg-muted hover:text-foreground sm:inline-flex"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          返回工具导航
        </Link>
      </div>
    </div>
  )
}
