import { Sparkles } from 'lucide-react'
import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { publicApi } from '@/api-services'
import {
  Button,
  CategoryIcon,
  EmptyState,
  LoadError,
  Pagination,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  ToolCard,
  ToolCardSkeleton,
} from '@/components'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useCategories } from '@/hooks/useCategories'
import { usePageTitle } from '@/hooks/usePageTitle'
import { PAGE_WIDTH } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { FilterChip } from './components'

const PAGE_SIZE = 12

export function ToolsPage() {
  const { categories } = useCategories()
  const [searchParams, setSearchParams] = useSearchParams()

  const category = searchParams.get('category') ?? ''
  const featured = searchParams.get('featured') === '1'
  const sort: 'created' | 'name' = searchParams.get('sort') === 'name' ? 'name' : 'created'
  const page = Math.max(1, Number(searchParams.get('page')) || 1)

  usePageTitle('工具导航')

  const updateParams = useCallback(
    (patch: Record<string, string | null>, resetPage = true) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [key, value] of Object.entries(patch)) {
            if (value === null || value === '') next.delete(key)
            else next.set(key, value)
          }
          if (resetPage) next.delete('page')
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const toolsState = useAsyncData(async () => {
    const res = await publicApi.getTools({
      page,
      limit: PAGE_SIZE,
      category,
      featured: featured ? '1' : '',
      sort,
    })
    const data = res.data.data
    if (!data) throw new Error('数据为空')
    return data
  }, [page, category, featured, sort])

  const stats = toolsState.data?.stats
  const totalText = toolsState.loading
    ? '…'
    : toolsState.error
      ? '-'
      : String(toolsState.data?.total ?? 0)
  const hasFilter = Boolean(category || featured)

  function clearFilters() {
    updateParams({ category: null, featured: null })
  }

  return (
    <div className={cn(PAGE_WIDTH, 'py-8')}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">工具导航</h1>
          <p className="mt-1.5 text-sm text-text-2">按分类浏览已收录的工具，点击卡片查看详情</p>
        </div>
        <p className="text-xs text-text-3">
          已收录 <span className="font-semibold text-foreground">{stats ? stats.tools : '—'}</span>{' '}
          个工具 ·{' '}
          <span className="font-semibold text-foreground">{stats ? stats.categories : '—'}</span>{' '}
          个分类
        </p>
      </div>

      <section id="tools-section" className="mt-6 scroll-mt-20">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="分类筛选">
          <FilterChip
            active={!category && !featured}
            onClick={() => updateParams({ category: null, featured: null })}
          >
            全部
          </FilterChip>
          <FilterChip
            active={featured}
            onClick={() => updateParams({ featured: '1', category: null })}
          >
            <Sparkles className="size-3.5" aria-hidden="true" />
            精选
          </FilterChip>
          {categories.map((item) => (
            <FilterChip
              key={item.slug}
              active={category === item.slug}
              onClick={() => updateParams({ category: item.slug, featured: null })}
            >
              <CategoryIcon icon={item.icon} className="size-4" />
              {item.label}
              <span className="text-[11px] opacity-60">{item.count}</span>
            </FilterChip>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-text-3">
            共找到 <span className="font-medium text-foreground">{totalText}</span> 个工具
          </p>
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-3">排序</span>
            <Select
              value={sort}
              onValueChange={(value) => updateParams({ sort: value === 'created' ? null : value })}
            >
              <SelectTrigger className="h-8 w-[120px] text-xs" aria-label="排序方式">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="created">最近收录</SelectItem>
                <SelectItem value="name">名称排序</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-4">
          {toolsState.error ? (
            <LoadError onRetry={toolsState.reload} />
          ) : toolsState.loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <ToolCardSkeleton key={index} />
              ))}
            </div>
          ) : toolsState.data && toolsState.data.items.length > 0 ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {toolsState.data.items.map((tool) => (
                  <ToolCard key={tool.id} tool={tool} />
                ))}
              </div>
              <Pagination
                className="mt-8"
                page={page}
                total={toolsState.data.total}
                limit={toolsState.data.limit}
                onChange={(next) => {
                  updateParams({ page: next > 1 ? String(next) : null }, false)
                  document
                    .getElementById('tools-section')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }}
              />
            </>
          ) : (
            <EmptyState
              text="这个筛选下还没有工具"
              hint={hasFilter ? '换个分类看看，或清空筛选条件' : '管理员添加工具后会显示在这里'}
              action={
                hasFilter ? (
                  <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                    清空筛选
                  </Button>
                ) : undefined
              }
            />
          )}
        </div>
      </section>
    </div>
  )
}
