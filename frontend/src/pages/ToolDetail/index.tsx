import {
  ArrowLeft,
  BookOpen,
  CalendarPlus,
  Code2,
  Copy,
  ExternalLink,
  Globe,
  Layers,
  PlayCircle,
  RefreshCw,
  Scale,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { publicApi } from '@/api-services'
import {
  Badge,
  Button,
  Card,
  CategoryIcon,
  EmptyState,
  LoadError,
  MarkdownContent,
  Skeleton,
  toast,
  ToolCard,
} from '@/components'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useCategories } from '@/hooks/useCategories'
import { usePageTitle } from '@/hooks/usePageTitle'
import { PAGE_WIDTH } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { formatDate, hostnameOf } from '@/utils/format'
import { errorStatus } from '@/utils/request'
import { BackToTopButton, DetailBreadcrumb, ToolDetailSkeleton } from './components'

interface MetaItem {
  label: string
  value: string
  icon: LucideIcon
}

export function ToolDetailPage() {
  const { id = '' } = useParams()
  const { bySlug, labelOf } = useCategories()

  const state = useAsyncData(async () => {
    const res = await publicApi.getTool(id)
    const data = res.data.data
    if (!data) throw new Error('数据为空')
    return data
  }, [id])

  const tool = state.data?.tool
  const notFound = !state.loading && errorStatus(state.error) === 404
  usePageTitle(tool?.name ?? (notFound ? '工具不存在' : undefined))

  if (state.loading) {
    return (
      <div className={cn(PAGE_WIDTH, 'py-6 sm:py-8')}>
        <Skeleton className="h-4 w-48" />
        <ToolDetailSkeleton />
      </div>
    )
  }

  if (notFound) {
    return (
      <div className={cn(PAGE_WIDTH, 'py-10')}>
        <EmptyState
          text="工具不存在或已下架"
          hint="它可能已被移除，去看看其他工具吧"
          action={
            <Button asChild variant="outline" size="sm">
              <Link to="/tools">浏览全部工具</Link>
            </Button>
          }
        />
      </div>
    )
  }

  if (state.error || !state.data) {
    return (
      <div className={cn(PAGE_WIDTH, 'py-10')}>
        <LoadError onRetry={state.reload} />
      </div>
    )
  }

  const { tool: detail, related } = state.data
  const category = bySlug(detail.category)
  const icon = category?.icon ?? { type: 'lucide', value: 'tags' }
  const hasContent = detail.content.trim().length > 0
  const meta: MetaItem[] = [
    { label: '网址', value: hostnameOf(detail.url) || detail.url, icon: Globe },
    { label: '分类', value: labelOf(detail.category), icon: Layers },
    ...(detail.githubLanguage
      ? [{ label: '开发语言', value: detail.githubLanguage, icon: Code2 }]
      : []),
    ...(detail.githubLicense
      ? [{ label: '开源协议', value: detail.githubLicense, icon: Scale }]
      : []),
    { label: '收录时间', value: formatDate(detail.createdAt), icon: CalendarPlus },
    { label: '更新时间', value: formatDate(detail.updatedAt), icon: RefreshCw },
  ]

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(detail.url)
      toast.success('链接已复制')
    } catch {
      toast.error('复制失败，请手动复制链接')
    }
  }

  return (
    <>
      <DetailBreadcrumb
        name={detail.name}
        categorySlug={detail.category}
        categoryLabel={category?.label ?? labelOf(detail.category)}
        linked={Boolean(category)}
      />

      <div className={cn(PAGE_WIDTH, 'pb-6 sm:pb-8')}>
        <Card className="relative mt-3 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-br from-[#2f6fb5]/[0.10] via-transparent to-[#7c5cff]/[0.12]"
          style={{
            maskImage: 'linear-gradient(to bottom, black 35%, transparent)',
            WebkitMaskImage: 'linear-gradient(to bottom, black 35%, transparent)',
          }}
        />
        <div className="relative p-5 sm:p-6 lg:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-card shadow-sm sm:size-20">
              {detail.image ? (
                <img src={detail.image} alt="" className="size-full object-cover" />
              ) : (
                <span className="flex size-full items-center justify-center bg-gradient-to-br from-[#2f6fb5] to-[#7c5cff] text-white">
                  <CategoryIcon icon={icon} className="size-8 sm:size-9" />
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {category ? (
                  <Link
                    to={`/tools?category=${encodeURIComponent(detail.category)}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/80 px-2.5 py-1 text-xs text-text-2 transition-colors hover:border-ring/40 hover:text-foreground"
                  >
                    <CategoryIcon icon={icon} className="size-3.5" />
                    {category.label}
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/80 px-2.5 py-1 text-xs text-text-2">
                    <CategoryIcon icon={icon} className="size-3.5" />
                    {labelOf(detail.category)}
                  </span>
                )}
                {detail.featured && (
                  <Badge variant="verified">
                    <Sparkles className="size-3" aria-hidden="true" />
                    精选
                  </Badge>
                )}
                {detail.githubLanguage && <Badge variant="outline">{detail.githubLanguage}</Badge>}
                {detail.githubLicense && <Badge variant="outline">{detail.githubLicense}</Badge>}
              </div>

              <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {detail.name}
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-text-2 sm:text-[15px]">
                {detail.description}
              </p>

              {detail.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {detail.tags.map((tag) => (
                    <Badge key={tag} variant="default">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Button asChild className="h-10 rounded-full px-5 text-sm">
                  <a href={detail.url} target="_blank" rel="noopener noreferrer">
                    访问网站
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                </Button>
                {detail.demoUrl && (
                  <Button asChild variant="outline" className="h-10 rounded-full px-5 text-sm">
                    <a href={detail.demoUrl} target="_blank" rel="noopener noreferrer">
                      查看演示
                      <PlayCircle className="size-3.5" aria-hidden="true" />
                    </a>
                  </Button>
                )}
                <Button type="button" variant="outline" className="h-10 rounded-full px-5 text-sm" onClick={copyLink}>
                  <Copy className="size-3.5" aria-hidden="true" />
                  复制链接
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {hasContent ? (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section aria-label="详细介绍" className="min-w-0">
            <Card className="p-5 sm:p-7">
              <div className="mb-5 flex items-center gap-2 border-b border-border pb-4">
                <span className="flex size-7 items-center justify-center rounded-lg bg-muted text-ring">
                  <BookOpen className="size-4" aria-hidden="true" />
                </span>
                <h2 className="text-base font-semibold text-foreground">详细介绍</h2>
              </div>
              <MarkdownContent content={detail.content} />
            </Card>
          </section>

          <aside className="lg:sticky lg:top-20">
            <Card className="p-5">
              <h2 className="text-sm font-semibold text-foreground">工具信息</h2>
              <dl className="mt-3 divide-y divide-border">
                {meta.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-3 py-2.5 text-[13px]"
                  >
                    <dt className="flex shrink-0 items-center gap-2 text-text-3">
                      <item.icon className="size-3.5" aria-hidden="true" />
                      {item.label}
                    </dt>
                    <dd className="truncate font-medium text-foreground" title={item.value}>
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>
          </aside>
        </div>
      ) : (
        <Card className="mt-6 p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-foreground">工具信息</h2>
          <dl className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {meta.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3 rounded-md bg-muted/60 px-3 py-2 text-[13px]"
              >
                <dt className="flex shrink-0 items-center gap-2 text-text-3">
                  <item.icon className="size-3.5" aria-hidden="true" />
                  {item.label}
                </dt>
                <dd className="truncate font-medium text-foreground" title={item.value}>
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      )}

      {related.length > 0 && (
        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">相关工具</h2>
            <Link
              to={`/tools?category=${encodeURIComponent(detail.category)}`}
              className="text-[13px] text-ring hover:underline"
            >
              查看同分类 →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ToolCard key={item.id} tool={item} />
            ))}
          </div>
        </section>
      )}

        <div className="mt-8">
          <Link
            to="/tools"
            className="inline-flex items-center gap-1.5 text-[13px] text-text-2 hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            返回工具导航
          </Link>
        </div>
      </div>

      <BackToTopButton />
    </>
  )
}
