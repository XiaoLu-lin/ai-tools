import { ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components'
import { useSearchDialog } from '@/hooks/useSearchDialog'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { PAGE_WIDTH } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { HeroPreview } from '../HeroPreview'

interface HomeHeroProps {
  stats?: Htools.Stats
  loading: boolean
  latest: Htools.Tool[]
}

/** 首页首屏：标题、副标题、主按钮、收录数据与浏览器窗口预览。 */
export function HomeHero({ stats, loading, latest }: HomeHeroProps) {
  const { settings } = useSiteSettings()
  const { openSearch } = useSearchDialog()

  return (
    <section className="relative -mt-14 overflow-hidden border-b border-border">
      {/* 背景光晕（向上延伸到透明顶栏后方） */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="home-glow-drift absolute -top-36 left-1/2 -ml-[380px] h-[460px] w-[760px] rounded-full bg-[radial-gradient(closest-side,rgba(47,111,181,0.22),transparent)] blur-2xl dark:bg-[radial-gradient(closest-side,rgba(107,155,210,0.2),transparent)]" />
        <div className="home-glow-drift absolute top-8 left-[10%] size-64 rounded-full bg-[radial-gradient(closest-side,rgba(124,92,255,0.18),transparent)] blur-2xl [animation-delay:-6s]" />
        <div className="home-glow-drift absolute top-24 right-[8%] size-72 rounded-full bg-[radial-gradient(closest-side,rgba(14,165,233,0.14),transparent)] blur-2xl [animation-delay:-3s]" />
      </div>

      <div
        className={cn(
          PAGE_WIDTH,
          'relative flex flex-col items-center pt-[105px] pb-12 text-center sm:pt-[121px] sm:pb-16',
        )}
      >
        <Link
          to="/tools"
          className="home-rise inline-flex items-center gap-1.5 rounded-full border border-border bg-card/70 px-3 py-1 text-xs text-text-2 backdrop-blur transition-colors hover:border-ring/40 hover:text-foreground"
        >
          <Sparkles className="size-3.5 text-[#7c5cff]" aria-hidden="true" />
          {stats ? `已收录 ${stats.tools} 个工具 · 覆盖 ${stats.categories} 个分类` : settings.name}
          <ArrowUpRight className="size-3.5 text-text-3" aria-hidden="true" />
        </Link>

        <h1 className="home-rise mt-5 max-w-3xl text-4xl leading-[1.14] font-bold tracking-tight text-foreground [animation-delay:80ms] sm:text-5xl lg:text-[56px]">
          {settings.hero.titleTop}
          <span className="block bg-gradient-to-r from-[#2f6fb5] via-[#5b5bd6] to-[#7c5cff] bg-clip-text text-transparent">
            {settings.hero.titleBottom}
          </span>
        </h1>

        {settings.subtitle && (
          <p className="home-rise mt-4 max-w-xl text-sm leading-relaxed text-text-2 [animation-delay:140ms] sm:text-base">
            {settings.subtitle}
          </p>
        )}

        <div className="home-rise mt-6 flex flex-wrap items-center justify-center gap-2.5 [animation-delay:200ms]">
          <Button asChild className="h-11 rounded-full px-6 text-sm shadow-md shadow-[#2f6fb5]/25">
            <Link to="/tools">
              浏览全部工具
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-11 rounded-full bg-card/70 px-6 text-sm">
            <Link to="/about">关于本站</Link>
          </Button>
        </div>

        <div className="home-rise mt-7 flex items-center gap-5 [animation-delay:260ms] sm:gap-8">
          <div className="flex flex-col items-center">
            <strong className="text-xl font-bold text-foreground tabular-nums">
              {stats ? stats.tools : '—'}
            </strong>
            <span className="mt-0.5 text-xs text-text-3">收录工具</span>
          </div>
          <span className="h-8 w-px bg-border" aria-hidden="true" />
          <div className="flex flex-col items-center">
            <strong className="text-xl font-bold text-foreground tabular-nums">
              {stats ? stats.categories : '—'}
            </strong>
            <span className="mt-0.5 text-xs text-text-3">工具分类</span>
          </div>
          <span className="h-8 w-px bg-border" aria-hidden="true" />
          <button
            type="button"
            onClick={openSearch}
            className="group flex cursor-pointer flex-col items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <strong className="text-xl font-bold text-foreground">Ctrl K</strong>
            <span className="mt-0.5 text-xs text-text-3 transition-colors group-hover:text-ring">
              快捷搜索
            </span>
          </button>
        </div>

        <HeroPreview tools={latest} loading={loading} siteName={settings.name} />
      </div>
    </section>
  )
}
