import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, EmptyState, LoadError, ToolCard, ToolCardSkeleton } from '@/components'
import { PAGE_WIDTH } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { HOME_LATEST_LIMIT } from '../../lib/home'

interface LatestSectionProps {
  tools: Htools.Tool[]
  loading: boolean
  error: unknown
  onRetry: () => void
}

/** 首页最近收录区块：加载骨架、错误重试、空态与工具卡片网格。 */
export function LatestSection({ tools, loading, error, onRetry }: LatestSectionProps) {
  return (
    <section id="latest-tools" className={cn(PAGE_WIDTH, 'mt-16 sm:mt-20')}>
      <div className="mb-6 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            最近收录
          </h2>
          <p className="mt-1.5 text-sm text-text-2">最新加入导航的工具，持续更新</p>
        </div>
        <Link
          to="/tools"
          className="inline-flex shrink-0 items-center gap-1 text-[13px] text-ring hover:underline"
        >
          查看全部
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {error ? (
        <LoadError onRetry={onRetry} />
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: HOME_LATEST_LIMIT }).map((_, index) => (
            <ToolCardSkeleton key={index} />
          ))}
        </div>
      ) : tools.length > 0 ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
          <div className="mt-8 flex justify-center">
            <Button asChild variant="outline" className="h-10 rounded-full px-5 text-sm">
              <Link to="/tools">
                探索全部工具
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </>
      ) : (
        <EmptyState text="还没有收录工具" hint="新工具正在整理中，敬请期待" />
      )}
    </section>
  )
}
