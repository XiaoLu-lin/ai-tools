import { ArrowRight, ChevronLeft, ChevronRight, ExternalLink, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState, type TouchEvent } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, CategoryIcon } from '@/components'
import { useCategories } from '@/hooks/useCategories'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { cn } from '@/lib/utils'

const AUTOPLAY_MS = 5000
const SWIPE_THRESHOLD_PX = 40

interface FeaturedCarouselProps {
  tools: Htools.Tool[]
  className?: string
}

function SlidePreview({ tool }: { tool: Htools.Tool }) {
  const { bySlug, labelOf } = useCategories()
  const icon = bySlug(tool.category)?.icon ?? { type: 'lucide', value: 'tags' }

  return (
    <div aria-hidden="true" className="relative hidden w-[300px] shrink-0 lg:block">
      <div className="rounded-2xl border border-border bg-card/85 p-4 shadow-lg backdrop-blur">
        <div className="flex items-center gap-2.5">
          <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
            {tool.image ? (
              <img src={tool.image} alt="" className="size-full object-cover" loading="lazy" />
            ) : (
              <span className="flex size-full items-center justify-center bg-gradient-to-br from-[#2f6fb5] to-[#7c5cff] text-white">
                <CategoryIcon icon={icon} className="size-5" />
              </span>
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">{tool.name}</p>
            <p className="truncate text-[11px] text-text-3">{labelOf(tool.category)}</p>
          </div>
          <Sparkles className="size-4 shrink-0 text-[#7c5cff]" />
        </div>
        <div className="mt-4 space-y-2">
          <div className="h-2.5 w-full rounded-full bg-muted" />
          <div className="h-2.5 w-4/5 rounded-full bg-muted" />
          <div className="h-2.5 w-3/5 rounded-full bg-muted" />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className={cn(
                'h-12 rounded-lg border border-border',
                index === 0 ? 'bg-gradient-to-br from-[#2f6fb5]/15 to-[#7c5cff]/15' : 'bg-muted/50',
              )}
            />
          ))}
        </div>
      </div>
      <div className="absolute -right-6 -bottom-5 -z-10 size-40 rounded-full bg-[#7c5cff]/15 blur-3xl" />
    </div>
  )
}

/** 精选工具轮播：自动播放、悬停/聚焦暂停、左右键与触摸滑动切换，指示点带播放进度。 */
export function FeaturedCarousel({ tools, className }: FeaturedCarouselProps) {
  const { bySlug, labelOf } = useCategories()
  const reduceMotion = usePrefersReducedMotion()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const touchStartX = useRef<number | null>(null)

  const count = tools.length
  const safeIndex = count > 0 ? index % count : 0
  const running = count > 1 && !paused && !reduceMotion

  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(() => setIndex((value) => (value + 1) % count), AUTOPLAY_MS)
    return () => window.clearTimeout(timer)
  }, [running, safeIndex, count])

  if (count === 0) return null

  function goTo(next: number) {
    setIndex(((next % count) + count) % count)
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.touches[0]?.clientX ?? null
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const startX = touchStartX.current
    touchStartX.current = null
    if (startX === null) return
    const deltaX = (event.changedTouches[0]?.clientX ?? startX) - startX
    if (Math.abs(deltaX) < SWIPE_THRESHOLD_PX) return
    goTo(deltaX < 0 ? safeIndex + 1 : safeIndex - 1)
  }

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="精选工具轮播"
      className={cn('overflow-hidden rounded-2xl border border-border bg-card', className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false)
      }}
      onKeyDown={(event) => {
        if (count <= 1) return
        if (event.key === 'ArrowLeft') {
          event.preventDefault()
          goTo(safeIndex - 1)
        } else if (event.key === 'ArrowRight') {
          event.preventDefault()
          goTo(safeIndex + 1)
        }
      }}
    >
      <div
        className={cn(
          'flex transition-transform duration-500 ease-out',
          reduceMotion && 'transition-none',
        )}
        style={{ transform: `translateX(-${safeIndex * 100}%)` }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {tools.map((tool, slideIndex) => {
          const active = slideIndex === safeIndex
          const icon = bySlug(tool.category)?.icon ?? { type: 'lucide', value: 'tags' }
          return (
            <article
              key={tool.id}
              inert={!active}
              aria-roledescription="slide"
              aria-label={`第 ${slideIndex + 1} 个精选工具，共 ${count} 个`}
              className="relative w-full shrink-0 overflow-hidden"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#2f6fb5]/[0.08] via-transparent to-[#7c5cff]/[0.12]"
              />
              <div className="relative flex flex-col gap-6 p-5 sm:p-7 lg:flex-row lg:items-center lg:gap-8 lg:p-8">
                <div className="flex min-w-0 flex-1 flex-col items-start gap-3.5">
                  <div className="flex items-center gap-3">
                    <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                      {tool.image ? (
                        <img src={tool.image} alt="" className="size-full object-cover" loading="lazy" />
                      ) : (
                        <span className="flex size-full items-center justify-center bg-gradient-to-br from-[#2f6fb5] to-[#7c5cff] text-white">
                          <CategoryIcon icon={icon} className="size-7" />
                        </span>
                      )}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/tools?category=${encodeURIComponent(tool.category)}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/80 px-2.5 py-1 text-xs text-text-2 transition-colors hover:border-ring/40 hover:text-foreground"
                      >
                        <CategoryIcon icon={icon} className="size-3.5" />
                        {labelOf(tool.category)}
                      </Link>
                      <Badge variant="verified">
                        <Sparkles className="size-3" aria-hidden="true" />
                        编辑精选
                      </Badge>
                    </div>
                  </div>

                  <h3 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    {tool.name}
                  </h3>
                  <p className="line-clamp-3 max-w-xl text-sm leading-relaxed text-text-2">
                    {tool.description}
                  </p>

                  {(tool.tags.length > 0 || tool.githubLanguage || tool.githubLicense) && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {tool.tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-text-2"
                        >
                          {tag}
                        </span>
                      ))}
                      {tool.githubLanguage && (
                        <Badge variant="outline">{tool.githubLanguage}</Badge>
                      )}
                      {tool.githubLicense && <Badge variant="outline">{tool.githubLicense}</Badge>}
                    </div>
                  )}

                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <Button asChild className="h-10 rounded-full px-5 text-sm">
                      <Link to={`/tools/${tool.id}`}>
                        查看详情
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </Button>
                    {tool.url && (
                      <Button asChild variant="outline" className="h-10 rounded-full px-5 text-sm">
                        <a href={tool.url} target="_blank" rel="noopener noreferrer">
                          访问网站
                          <ExternalLink className="size-3.5" aria-hidden="true" />
                        </a>
                      </Button>
                    )}
                  </div>
                </div>

                <SlidePreview tool={tool} />
              </div>
            </article>
          )
        })}
      </div>

      {count > 1 && (
        <div className="relative flex items-center justify-between gap-3 border-t border-border bg-card/60 px-4 py-3 sm:px-5">
          <span className="text-xs text-text-3 tabular-nums" aria-live="polite">
            {safeIndex + 1} / {count}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="上一个精选工具"
              onClick={() => goTo(safeIndex - 1)}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-text-2 transition-colors hover:border-ring/40 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-1.5">
              {tools.map((tool, dotIndex) => {
                const active = dotIndex === safeIndex
                return (
                  <button
                    key={tool.id}
                    type="button"
                    aria-label={`切换到第 ${dotIndex + 1} 个精选工具`}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => goTo(dotIndex)}
                    className={cn(
                      'relative h-1.5 cursor-pointer overflow-hidden rounded-full transition-all duration-300 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none',
                      active ? 'w-8 bg-border' : 'w-1.5 bg-border hover:bg-text-3',
                    )}
                  >
                    {active && (
                      <span
                        key={`${safeIndex}-${running ? 'run' : 'stop'}`}
                        className="absolute inset-0 origin-left rounded-full bg-ring"
                        style={
                          running
                            ? { animation: `featured-progress ${AUTOPLAY_MS}ms linear forwards` }
                            : reduceMotion
                              ? { transform: 'scaleX(1)' }
                              : undefined
                        }
                      />
                    )}
                  </button>
                )
              })}
            </div>
            <button
              type="button"
              aria-label="下一个精选工具"
              onClick={() => goTo(safeIndex + 1)}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-text-2 transition-colors hover:border-ring/40 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
