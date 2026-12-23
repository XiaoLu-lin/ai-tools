import { Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminCategoriesApi, adminToolsApi } from '@/api-services'
import {
  Badge,
  Button,
  Card,
  CategoryIcon,
  ConfirmDialog,
  EmptyState,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Input,
  LoadError,
  Pagination,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  toast,
} from '@/components'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { formatDate, hostnameOf } from '@/utils/format'

const PAGE_SIZE = 20
const STICKY_HEAD = 'sticky top-0 z-10 bg-muted shadow-[inset_0_-1px_0_0_var(--border)]'

interface AdminCategoryOption {
  slug: string
  label: string
  icon: Htools.CategoryIcon
}

type FeaturedFilter = 'all' | 'featured' | 'normal'

export function AdminToolsPage() {
  useDocumentTitle('工具管理 · 管理后台')

  const [q, setQ] = useState('')
  const debouncedQ = useDebouncedValue(q.trim(), 350)
  const [category, setCategory] = useState('all')
  const [featured, setFeatured] = useState<FeaturedFilter>('all')
  const [sort, setSort] = useState<'created' | 'name'>('created')
  const [page, setPage] = useState(1)

  const [categories, setCategories] = useState<AdminCategoryOption[]>([])
  const [deleting, setDeleting] = useState<Htools.Tool | null>(null)

  useEffect(() => {
    setPage(1)
  }, [debouncedQ])

  useEffect(() => {
    let alive = true
    adminCategoriesApi.list().then(
      (res) => {
        if (!alive) return
        const items = res.data.data?.items ?? []
        setCategories(
          items.map((item) => ({
            slug: item.slug,
            label: item.label,
            icon:
              item.iconType === 'default'
                ? { type: 'lucide', value: item.defaultIcon }
                : { type: item.iconType, value: item.iconValue },
          })),
        )
      },
      () => {
        // 分类仅用于筛选下拉与行图标兜底，失败不阻塞列表
      },
    )
    return () => {
      alive = false
    }
  }, [])

  const state = useAsyncData(async () => {
    const res = await adminToolsApi.list({
      page,
      limit: PAGE_SIZE,
      q: debouncedQ,
      category: category === 'all' ? '' : category,
      featured: featured === 'all' ? '' : featured === 'featured' ? '1' : '0',
      sort,
    })
    const data = res.data.data
    if (!data) throw new Error('数据为空')
    return data
  }, [page, debouncedQ, category, featured, sort])

  const categoryMap = new Map(categories.map((item) => [item.slug, item]))
  const hasFilter = Boolean(q.trim() || category !== 'all' || featured !== 'all')
  const total = state.data?.total ?? 0

  async function handleDelete() {
    if (!deleting) return
    await adminToolsApi.remove(deleting.id)
    toast.success('工具已删除')
    const isLastItem = state.data?.items.length === 1
    setDeleting(null)
    if (isLastItem && page > 1) setPage(page - 1)
    else state.reload()
  }

  function clearFilters() {
    setQ('')
    setCategory('all')
    setFeatured('all')
    setPage(1)
  }

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-foreground">工具管理</h1>
          <p className="mt-1 text-xs text-text-2">
            共 {state.loading ? '…' : total} 个工具
          </p>
        </div>
        <Button asChild>
          <Link to="/admin/tools/new">
            <Plus className="size-4" aria-hidden="true" />
            添加工具
          </Link>
        </Button>
      </div>

      <div className="mt-4 flex shrink-0 flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-60">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-text-3"
            aria-hidden="true"
          />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜索工具名称或简介…"
            aria-label="搜索工具"
            className="h-8 pr-8 pl-8 text-xs"
          />
          {q && (
            <button
              type="button"
              aria-label="清除搜索"
              onClick={() => setQ('')}
              className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-full p-0.5 text-text-3 hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <Select
          value={category}
          onValueChange={(value) => {
            setCategory(value)
            setPage(1)
          }}
        >
          <SelectTrigger className="h-8 w-[150px] text-xs" aria-label="按分类筛选">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部分类</SelectItem>
            {categories.map((item) => (
              <SelectItem key={item.slug} value={item.slug}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={featured}
          onValueChange={(value) => {
            setFeatured(value as FeaturedFilter)
            setPage(1)
          }}
        >
          <SelectTrigger className="h-8 w-[116px] text-xs" aria-label="按精选筛选">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部工具</SelectItem>
            <SelectItem value="featured">精选工具</SelectItem>
            <SelectItem value="normal">普通工具</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={sort}
          onValueChange={(value) => {
            setSort(value as 'created' | 'name')
            setPage(1)
          }}
        >
          <SelectTrigger className="h-8 w-[116px] text-xs" aria-label="排序方式">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="created">最近收录</SelectItem>
            <SelectItem value="name">名称排序</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="mt-4 flex min-h-0 flex-1 flex-col overflow-hidden">
        {state.error ? (
          <LoadError className="flex flex-1 flex-col justify-center" onRetry={state.reload} />
        ) : state.loading ? (
          <div className="min-h-0 flex-1 space-y-2 overflow-hidden p-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : state.data && state.data.items.length > 0 ? (
          <Table containerClassName="min-h-0 flex-1 overflow-auto [scrollbar-width:thin]">
            <TableHeader>
              <TableRow>
                <TableHead className={`${STICKY_HEAD} px-4 py-2.5`}>工具</TableHead>
                <TableHead className={`${STICKY_HEAD} px-3 py-2.5`}>分类</TableHead>
                <TableHead className={`${STICKY_HEAD} px-3 py-2.5`}>标签</TableHead>
                <TableHead className={`${STICKY_HEAD} px-3 py-2.5`}>精选</TableHead>
                <TableHead className={`${STICKY_HEAD} px-3 py-2.5`}>收录时间</TableHead>
                <TableHead className={`${STICKY_HEAD} px-4 py-2.5 text-right`}>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.data.items.map((tool) => {
                const cat = categoryMap.get(tool.category)
                return (
                  <TableRow key={tool.id} className="align-middle hover:bg-hover/60">
                    <TableCell className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted">
                          {tool.image ? (
                            <img src={tool.image} alt="" className="size-full object-cover" />
                          ) : (
                            <CategoryIcon
                              icon={cat?.icon ?? { type: 'lucide', value: 'tags' }}
                              className="size-4 text-ring"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-[220px] truncate text-[13px] font-medium text-foreground">
                            {tool.name}
                          </p>
                          <p className="max-w-[220px] truncate text-[11px] text-text-3">
                            {hostnameOf(tool.url) || tool.url}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-3 py-2.5 whitespace-nowrap text-text-2">
                      {cat?.label ?? tool.category}
                    </TableCell>
                    <TableCell className="px-3 py-2.5">
                      {tool.tags.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1">
                          {tool.tags.slice(0, 2).map((tag) => (
                            <Badge key={tag} variant="default">
                              {tag}
                            </Badge>
                          ))}
                          {tool.tags.length > 2 && (
                            <HoverCard openDelay={120} closeDelay={80}>
                              <HoverCardTrigger asChild>
                                <button
                                  type="button"
                                  aria-label={`查看全部 ${tool.tags.length} 个标签`}
                                  className="cursor-pointer rounded-sm px-1 py-px text-[11px] text-text-3 transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
                                >
                                  +{tool.tags.length - 2}
                                </button>
                              </HoverCardTrigger>
                              <HoverCardContent align="start" className="w-auto">
                                <p className="mb-1.5 text-[11px] text-text-3">
                                  全部标签（{tool.tags.length}）
                                </p>
                                <div className="flex max-w-[240px] flex-wrap gap-1">
                                  {tool.tags.map((tag) => (
                                    <Badge key={tag} variant="default">
                                      {tag}
                                    </Badge>
                                  ))}
                                </div>
                              </HoverCardContent>
                            </HoverCard>
                          )}
                        </div>
                      ) : (
                        <span className="text-text-3">—</span>
                      )}
                    </TableCell>
                    <TableCell className="px-3 py-2.5">
                      {tool.featured ? (
                        <Badge variant="verified">精选</Badge>
                      ) : (
                        <span className="text-text-3">—</span>
                      )}
                    </TableCell>
                    <TableCell className="px-3 py-2.5 whitespace-nowrap text-text-2">
                      {formatDate(tool.createdAt)}
                    </TableCell>
                    <TableCell className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        <Button asChild variant="outline" size="sm">
                          <Link to={`/admin/tools/${tool.id}/edit`}>
                            <Pencil className="size-3" aria-hidden="true" />
                            编辑
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleting(tool)}
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          删除
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        ) : hasFilter ? (
          <EmptyState
            className="flex flex-1 flex-col justify-center"
            text="没有符合条件的工具"
            hint="试试调整搜索词或筛选条件"
            action={
              <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                清空筛选
              </Button>
            }
          />
        ) : (
          <EmptyState
            className="flex flex-1 flex-col justify-center"
            text="暂无工具"
            hint="点击「添加工具」录入第一个工具"
            action={
              <Button asChild variant="outline" size="sm">
                <Link to="/admin/tools/new">添加工具</Link>
              </Button>
            }
          />
        )}
      </Card>

      {!state.loading && !state.error && state.data && state.data.total > PAGE_SIZE && (
        <Pagination
          className="mt-5 shrink-0"
          page={page}
          total={state.data.total}
          limit={state.data.limit}
          onChange={setPage}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        title="删除工具"
        description={deleting ? `确定删除「${deleting.name}」吗？删除后无法恢复。` : undefined}
        confirmText="删除"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  )
}
