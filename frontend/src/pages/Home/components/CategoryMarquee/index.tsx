import { ArrowRight } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { CategoryIcon } from '@/components'
import { PAGE_WIDTH } from '@/lib/layout'
import { cn } from '@/lib/utils'

/** 分类不足 4 个时直接静态排列，避免跑马灯内容太少显得空旷 */
const STATIC_MAX = 3
/** 每行至少铺满的卡片数，不足时循环补齐，保证无缝滚动不露底 */
const MIN_CARDS_PER_ROW = 8
const CARD_STEP_PX = 236
const SCROLL_SPEED_PX_PER_SECOND = 55

function fillRow(items: Htools.PublicCategory[]) {
  if (items.length === 0) return []
  const total = Math.max(items.length, MIN_CARDS_PER_ROW)
  return Array.from({ length: total }, (_, index) => items[index % items.length])
}

function MarqueeCard({
  item,
  className,
  tabIndex,
}: {
  item: Htools.PublicCategory
  className?: string
  tabIndex?: number
}) {
  return (
    <Link
      to={`/tools?category=${encodeURIComponent(item.slug)}`}
      tabIndex={tabIndex}
      className={cn(
        'group/card flex w-[220px] shrink-0 flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-ring/40 hover:shadow-lg',
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-[26px] leading-none font-bold tracking-tight text-foreground">
          {item.count}
        </p>
        <p className="mt-1.5 truncate text-sm font-medium text-text-2">{item.label}</p>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-muted">
          <CategoryIcon icon={item.icon} className="size-[18px] text-ring" />
        </span>
        <span className="inline-flex items-center gap-1 text-xs text-text-3 transition-colors group-hover/card:text-ring">
          查看分类
          <ArrowRight
            className="size-3.5 transition-transform group-hover/card:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  )
}

interface CategoryMarqueeProps {
  categories: Htools.PublicCategory[]
}

/** 分类跑马灯：两行卡片反向无缝滚动，悬停或键盘聚焦时暂停；分类较少时自动退化为静态网格。 */
export function CategoryMarquee({ categories }: CategoryMarqueeProps) {
  if (categories.length === 0) return null

  const isStatic = categories.length <= STATIC_MAX

  return (
    <section className={cn(PAGE_WIDTH, 'mt-14 sm:mt-16')} aria-label="工具分类">
      <div className="mb-5 text-center">
        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          按分类浏览
        </h2>
        <p className="mt-1.5 text-sm text-text-2">从场景出发，快速找到趁手的工具</p>
      </div>

      {isStatic ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((item) => (
            <MarqueeCard key={item.slug} item={item} className="w-auto" />
          ))}
        </div>
      ) : (
        <div className="home-marquee home-marquee-mask space-y-3">
          {[0, 1].map((rowIndex) => {
            const rowItems = fillRow(categories.filter((_, index) => index % 2 === rowIndex))
            if (rowItems.length === 0) return null
            const duration = Math.round((rowItems.length * CARD_STEP_PX) / SCROLL_SPEED_PX_PER_SECOND)
            return (
              <div key={rowIndex} className="overflow-hidden">
                <div
                  className={cn('home-marquee-track flex w-max', rowIndex === 1 && 'is-reverse')}
                  style={{ '--marquee-duration': `${duration}s` } as CSSProperties}
                >
                  {[0, 1].map((copy) => (
                    <div
                      key={copy}
                      className="flex shrink-0 gap-4 pr-4"
                      aria-hidden={copy > 0 || undefined}
                    >
                      {rowItems.map((item, index) => (
                        <MarqueeCard
                          key={`${copy}-${item.slug}-${index}`}
                          item={item}
                          tabIndex={copy > 0 ? -1 : undefined}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
