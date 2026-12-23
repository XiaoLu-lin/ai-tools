import { Skeleton } from '@/components'
import { PAGE_WIDTH } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { FeaturedCarousel } from '../FeaturedCarousel'

function FeaturedSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-7 lg:p-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:gap-8">
        <div className="flex-1 space-y-3.5">
          <div className="flex items-center gap-3">
            <Skeleton className="size-14 rounded-2xl" />
            <Skeleton className="h-6 w-32 rounded-full" />
          </div>
          <Skeleton className="h-7 w-1/2" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <div className="flex gap-2 pt-1.5">
            <Skeleton className="h-10 w-28 rounded-full" />
            <Skeleton className="h-10 w-28 rounded-full" />
          </div>
        </div>
        <Skeleton className="hidden h-48 w-[300px] shrink-0 rounded-2xl lg:block" />
      </div>
    </div>
  )
}

interface FeaturedSectionProps {
  tools: Htools.Tool[]
  loading: boolean
}

/** 首页精选工具区块：加载时显示骨架，其余情况显示轮播。 */
export function FeaturedSection({ tools, loading }: FeaturedSectionProps) {
  return (
    <section id="featured-tools" className={cn(PAGE_WIDTH, 'mt-16 sm:mt-20')}>
      <div className="mb-6 text-center">
        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          精选工具
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-text-2">编辑精选推荐，优先体验</p>
      </div>
      {loading ? <FeaturedSkeleton /> : <FeaturedCarousel tools={tools} />}
    </section>
  )
}
