import {
  Activity,
  BarChart3,
  Compass,
  Eye,
  FileText,
  Globe,
  Info,
  MapPin,
  MonitorSmartphone,
  RefreshCw,
  UserPlus,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { adminVisitsApi } from '@/api-services'
import {
  Button,
  Card,
  EmptyState,
  LoadError,
  Pagination,
  Skeleton,
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { cn } from '@/lib/utils'
import {
  DistributionCard,
  MetricCard,
  RecordsToolbar,
  TrendChart,
  VisitRecordRow,
  VisitsSkeleton,
} from './components'
import {
  DEVICE_LABELS,
  RECORD_PAGE_SIZE,
  RANGE_OPTIONS,
  SOURCE_LABELS,
  STICKY_HEAD,
  formatCity,
  rangeLabel,
  type DeviceFilter,
  type SourceFilter,
} from './lib/visits'

export function AdminVisitsPage() {
  useDocumentTitle('访问统计 · 管理后台')

  const [range, setRange] = useState<Htools.VisitRange>('today')
  const [date, setDate] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [device, setDevice] = useState<DeviceFilter>('all')
  const [source, setSource] = useState<SourceFilter>('all')
  const [q, setQ] = useState('')
  const debouncedQ = useDebouncedValue(q.trim(), 350)

  useEffect(() => {
    setPage(1)
  }, [debouncedQ])

  const summaryState = useAsyncData(async () => {
    const [overviewRes, statsRes] = await Promise.all([
      adminVisitsApi.getOverview(range),
      adminVisitsApi.getStats(range),
    ])
    const overview = overviewRes.data.data
    const stats = statsRes.data.data
    if (!overview || !stats) throw new Error('数据为空')
    return { overview, stats }
  }, [range])

  const overview = summaryState.data?.overview ?? null
  const stats = summaryState.data?.stats ?? null
  const timeZone = overview?.timezone ?? 'Asia/Shanghai'
  const effectiveDate = date ?? overview?.today ?? ''

  const recordsState = useAsyncData(async () => {
    if (!effectiveDate) return null
    const res = await adminVisitsApi.getRecords({
      date: effectiveDate,
      page,
      limit: RECORD_PAGE_SIZE,
      device: device === 'all' ? '' : device,
      source: source === 'all' ? '' : source,
      q: debouncedQ,
    })
    return res.data.data
  }, [effectiveDate, page, device, source, debouncedQ])

  const refreshing = summaryState.loading || recordsState.loading
  const hasFilter = Boolean(debouncedQ || device !== 'all' || source !== 'all')
  const summaryError = Boolean(summaryState.error) && !overview

  function refreshAll() {
    summaryState.reload()
    recordsState.reload()
  }

  function clearFilters() {
    setQ('')
    setDevice('all')
    setSource('all')
    setPage(1)
  }

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-foreground">访问统计</h1>
          <p className="mt-1 text-xs text-text-2">
            {overview
              ? `按 ${overview.timezone} 时区统计 · 今天 ${overview.today} · 数据保留 ${overview.retentionDays === 0 ? '永久' : `${overview.retentionDays} 天`}`
              : '前台访问概览与访客流水'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="统计范围"
            className="inline-flex items-center rounded-full border border-border bg-card p-0.5"
          >
            {RANGE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={range === option.value}
                onClick={() => setRange(option.value)}
                className={cn(
                  'cursor-pointer rounded-full px-3 py-1 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
                  range === option.value
                    ? 'bg-primary font-medium text-primary-foreground'
                    : 'text-text-2 hover:text-foreground',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={refreshAll}
            disabled={refreshing}
            className="h-8"
          >
            <RefreshCw className={cn('size-3.5', refreshing && 'animate-spin')} aria-hidden="true" />
            刷新
          </Button>
        </div>
      </div>

      <div
        className="relative mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto pr-1 pb-1 [scrollbar-width:thin]"
        aria-busy={refreshing}
      >
        {overview && !overview.trackingEnabled && (
          <Card className="flex items-start gap-2.5 border-dashed p-3.5">
            <Info className="mt-0.5 size-4 shrink-0 text-text-3" aria-hidden="true" />
            <div className="text-xs">
              <p className="font-medium text-foreground">访问统计采集已关闭</p>
              <p className="mt-0.5 leading-relaxed text-text-2">
                后端配置了 HT_TRACK_ENABLED=false，前台不会写入新的访问流水；下方仍展示已记录的历史数据。
              </p>
            </div>
          </Card>
        )}

        {summaryError ? (
          <Card>
            <LoadError className="py-16" onRetry={summaryState.reload} />
          </Card>
        ) : !overview || !stats ? (
          <VisitsSkeleton />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <MetricCard
                label="独立访客 UV"
                value={overview.uv}
                prev={overview.prev.uv}
                icon={Users}
                hint="按匿名访客 ID 去重，同一访客在所选范围内只计一次"
              />
              <MetricCard
                label="页面浏览 PV"
                value={overview.pv}
                prev={overview.prev.pv}
                icon={Eye}
                hint="页面被打开的总次数，每次访问记一条流水"
              />
              <MetricCard
                label="新访客"
                value={overview.newVisitors}
                prev={overview.prev.newVisitors}
                icon={UserPlus}
                hint="首次访问本站的访客数（按匿名访客 ID 判断）"
              />
              <MetricCard
                label="会话数"
                value={overview.sessions}
                prev={overview.prev.sessions}
                icon={Activity}
                hint="30 分钟无新访问后重新计为新会话"
              />
            </div>

            <Card className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <BarChart3 className="size-3.5 text-text-3" aria-hidden="true" />
                  <h2 className="text-[13px] font-semibold text-foreground">访问趋势</h2>
                </div>
                <span className="text-[11px] text-text-3">{rangeLabel(range)} · 悬停柱状查看当日明细</span>
              </div>
              <div className="mt-2">
                <TrendChart points={overview.daily} />
              </div>
            </Card>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <DistributionCard
                title="来源渠道"
                icon={Compass}
                items={stats.sources}
                formatKey={(key) => SOURCE_LABELS[key] ?? key ?? '未知'}
                emptyHint="所选范围内暂无访问"
              />
              <DistributionCard
                title="热门页面"
                icon={FileText}
                items={stats.pages}
                emptyHint="所选范围内暂无访问"
              />
              <DistributionCard
                title="设备类型"
                icon={MonitorSmartphone}
                items={stats.devices}
                formatKey={(key) => DEVICE_LABELS[key] ?? key ?? '未知'}
                emptyHint="所选范围内暂无访问"
              />
              <DistributionCard
                title="浏览器"
                icon={Globe}
                items={stats.browsers}
                formatKey={(key) => key || '未知'}
                emptyHint="所选范围内暂无访问"
              />
              <DistributionCard
                title="热门城市"
                icon={MapPin}
                items={stats.cities}
                formatKey={formatCity}
                emptyHint="所选范围内暂无城市归属"
              />
            </div>

            <Card className="flex flex-col overflow-hidden">
              <RecordsToolbar
                date={effectiveDate}
                maxDate={overview.today}
                summary={recordsState.data?.summary}
                device={device}
                source={source}
                q={q}
                onDateChange={(value) => {
                  setDate(value || null)
                  setPage(1)
                }}
                onDeviceChange={(value) => {
                  setDevice(value)
                  setPage(1)
                }}
                onSourceChange={(value) => {
                  setSource(value)
                  setPage(1)
                }}
                onQChange={setQ}
              />

              {recordsState.error ? (
                <LoadError className="py-16" onRetry={recordsState.reload} />
              ) : recordsState.loading && !recordsState.data ? (
                <div className="space-y-2 p-4">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <Skeleton key={index} className="h-11 w-full" />
                  ))}
                </div>
              ) : recordsState.data && recordsState.data.items.length > 0 ? (
                <>
                  <Table containerClassName="max-h-[460px] overflow-auto [scrollbar-width:thin]">
                    <TableHeader>
                      <TableRow>
                        <TableHead className={`${STICKY_HEAD} px-4 py-2.5`}>时间</TableHead>
                        <TableHead className={`${STICKY_HEAD} px-3 py-2.5`}>访客</TableHead>
                        <TableHead className={`${STICKY_HEAD} px-3 py-2.5`}>IP / 归属地</TableHead>
                        <TableHead className={`${STICKY_HEAD} px-3 py-2.5`}>设备</TableHead>
                        <TableHead className={`${STICKY_HEAD} px-3 py-2.5`}>来源</TableHead>
                        <TableHead className={`${STICKY_HEAD} px-3 py-2.5`}>访问页面</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recordsState.data.items.map((record) => (
                        <VisitRecordRow key={record.id} record={record} timeZone={timeZone} />
                      ))}
                    </TableBody>
                  </Table>
                  {recordsState.data.total > RECORD_PAGE_SIZE && (
                    <div className="border-t border-border p-4">
                      <Pagination
                        page={page}
                        total={recordsState.data.total}
                        limit={recordsState.data.limit}
                        onChange={setPage}
                      />
                    </div>
                  )}
                </>
              ) : hasFilter ? (
                <EmptyState
                  text="当天没有符合条件的访问记录"
                  hint="试试调整设备、来源或搜索关键词"
                  action={
                    <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                      清空筛选
                    </Button>
                  }
                />
              ) : (
                <EmptyState text="当天还没有访问记录" hint="前台页面被打开后会自动记录在这里" />
              )}
            </Card>
          </>
        )}
      </div>

      <p className="mt-3 shrink-0 text-[11px] leading-relaxed text-text-3">
        访客以浏览器本地生成的匿名 ID 区分，不使用账号信息；访问时间按 {timeZone} 时区归类到天。机器人、后台页面与接口请求不计入。
      </p>
    </div>
  )
}
