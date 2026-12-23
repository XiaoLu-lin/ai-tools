import { ArrowRight, Boxes, Search, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CategoryIcon } from '@/components'
import { useCategories } from '@/hooks/useCategories'
import { useSearchDialog } from '@/hooks/useSearchDialog'

interface HeroPreviewProps {
  tools: Htools.Tool[]
  loading: boolean
  siteName: string
}

const PLACEHOLDER_COUNT = 6

/** Hero 下方的浏览器窗口预览：用真实数据模拟工具导航界面，点击卡片直达详情、搜索按钮唤起 Ctrl+K 面板。 */
export function HeroPreview({ tools, loading, siteName }: HeroPreviewProps) {
  const { categories, bySlug, labelOf } = useCategories()
  const { openSearch } = useSearchDialog()
  const previewCategories = categories.slice(0, 4)
  const previewTools = tools.slice(0, 6)
  const showPlaceholders = loading || previewTools.length === 0

  return (
    <div className="home-rise mt-10 w-full max-w-[980px] text-left [animation-delay:300ms]">
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_30px_80px_-40px_rgba(47,111,181,0.45)] dark:shadow-[0_30px_80px_-40px_rgba(0,0,0,0.8)]">
        {/* 窗口栏 */}
        <div className="flex items-center gap-2 border-b border-border bg-muted/60 px-3 py-2.5 sm:gap-3 sm:px-4">
          <span className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-[#ff5f57]" />
            <span className="size-2.5 rounded-full bg-[#febc2e]" />
            <span className="size-2.5 rounded-full bg-[#28c840]" />
          </span>
          <span className="mx-auto hidden min-w-0 flex-1 justify-center sm:flex">
            <span className="max-w-[280px] truncate rounded-md border border-border bg-background/70 px-3 py-1 text-[11px] text-text-3">
              {siteName} / tools
            </span>
          </span>
          <button
            type="button"
            onClick={openSearch}
            className="ml-auto inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px] text-text-3 transition-colors hover:border-ring/40 hover:text-foreground sm:ml-0"
          >
            <Search className="size-3 shrink-0" aria-hidden="true" />
            <span>搜索工具…</span>
            <span className="hidden shrink-0 items-center gap-0.5 sm:flex" aria-hidden="true">
              <kbd className="rounded border border-border bg-muted px-1 py-px font-sans text-[10px] leading-4">
                Ctrl
              </kbd>
              <kbd className="rounded border border-border bg-muted px-1 py-px font-sans text-[10px] leading-4">
                K
              </kbd>
            </span>
          </button>
        </div>

        {/* 窗口主体 */}
        <div className="flex">
          <aside className="hidden w-44 shrink-0 flex-col gap-0.5 border-r border-border bg-muted/30 p-3 sm:flex">
            <p className="px-2 pb-1.5 text-[11px] font-medium text-text-3">分类</p>
            <Link
              to="/tools"
              className="flex items-center gap-2 rounded-lg bg-card px-2 py-1.5 text-xs font-medium text-foreground shadow-sm ring-1 ring-border"
            >
              <Boxes className="size-3.5 shrink-0 text-ring" aria-hidden="true" />
              全部
            </Link>
            {previewCategories.map((item) => (
              <Link
                key={item.slug}
                to={`/tools?category=${encodeURIComponent(item.slug)}`}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-text-2 transition-colors hover:bg-card hover:text-foreground"
              >
                <CategoryIcon icon={item.icon} className="size-3.5" />
                <span className="truncate">{item.label}</span>
              </Link>
            ))}
          </aside>

          <div className="min-w-0 flex-1 p-3.5 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-foreground">最新收录</span>
              <Link to="/tools" className="text-xs text-ring hover:underline">
                全部工具 →
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3">
              {showPlaceholders
                ? Array.from({ length: PLACEHOLDER_COUNT }).map((_, index) => (
                    <div key={index} className="rounded-xl border border-border bg-background p-3">
                      <div className="flex items-center gap-2">
                        <span className="size-8 shrink-0 rounded-lg bg-muted" />
                        <div className="flex-1 space-y-1.5">
                          <div className="h-2.5 w-1/2 rounded bg-muted" />
                          <div className="h-2 w-1/3 rounded bg-muted" />
                        </div>
                      </div>
                      <div className="mt-2.5 h-2 w-full rounded bg-muted" />
                      <div className="mt-1.5 h-2 w-4/5 rounded bg-muted" />
                    </div>
                  ))
                : previewTools.map((tool) => {
                    const category = bySlug(tool.category)
                    const icon = category?.icon ?? { type: 'lucide', value: 'tags' }
                    return (
                      <Link
                        key={tool.id}
                        to={`/tools/${tool.id}`}
                        className="group/card flex flex-col gap-1.5 rounded-xl border border-border bg-background p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-ring/40 hover:shadow-md"
                      >
                        <div className="flex items-center gap-2">
                          <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                            {tool.image ? (
                              <img
                                src={tool.image}
                                alt=""
                                className="size-full object-cover"
                                loading="lazy"
                              />
                            ) : (
                              <CategoryIcon icon={icon} className="size-4 text-ring" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1">
                              <span className="truncate text-[13px] font-semibold text-foreground">
                                {tool.name}
                              </span>
                              {tool.featured && (
                                <Star
                                  className="size-3 shrink-0 fill-amber-400 text-amber-400"
                                  aria-hidden="true"
                                />
                              )}
                            </span>
                            <span className="block truncate text-[10.5px] text-text-3">
                              {labelOf(tool.category)}
                            </span>
                          </span>
                        </div>
                        <p className="line-clamp-2 text-[11.5px] leading-relaxed text-text-2">
                          {tool.description}
                        </p>
                        <span className="mt-auto inline-flex items-center gap-1 pt-0.5 text-[11px] font-medium text-ring opacity-0 transition-opacity group-hover/card:opacity-100">
                          查看详情
                          <ArrowRight className="size-3" aria-hidden="true" />
                        </span>
                      </Link>
                    )
                  })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
