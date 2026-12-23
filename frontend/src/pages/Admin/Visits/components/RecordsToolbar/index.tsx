import { Search, X } from 'lucide-react'
import {
  Badge,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components'
import { formatNumber, type DeviceFilter, type SourceFilter } from '../../lib/visits'

interface RecordsToolbarProps {
  date: string
  maxDate: string
  summary?: Htools.VisitRecordsSummary
  device: DeviceFilter
  source: SourceFilter
  q: string
  onDateChange: (date: string) => void
  onDeviceChange: (device: DeviceFilter) => void
  onSourceChange: (source: SourceFilter) => void
  onQChange: (q: string) => void
}

/** 访客流水卡片头部：标题、当日汇总徽标与日期 / 设备 / 来源 / 关键词筛选。 */
export function RecordsToolbar({
  date,
  maxDate,
  summary,
  device,
  source,
  q,
  onDateChange,
  onDeviceChange,
  onSourceChange,
  onQChange,
}: RecordsToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border p-4">
      <div className="mr-auto min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold text-foreground">访客流水</h2>
          <Badge variant="outline">
            {date}
            {summary ? ` · 共 ${formatNumber(summary.pv)} 次访问 · ${formatNumber(summary.uv)} 位访客` : ''}
          </Badge>
        </div>
        <p className="mt-1 text-xs text-text-2">每次页面访问一条流水，按访问时间倒序</p>
      </div>

      <Input
        type="date"
        value={date}
        max={maxDate}
        onChange={(event) => onDateChange(event.target.value || '')}
        aria-label="选择流水日期"
        className="h-8 w-[138px] text-xs"
      />

      <Select value={device} onValueChange={(value) => onDeviceChange(value as DeviceFilter)}>
        <SelectTrigger className="h-8 w-[104px] text-xs" aria-label="按设备筛选">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">全部设备</SelectItem>
          <SelectItem value="desktop">桌面端</SelectItem>
          <SelectItem value="mobile">移动端</SelectItem>
          <SelectItem value="tablet">平板</SelectItem>
          <SelectItem value="other">其他设备</SelectItem>
        </SelectContent>
      </Select>

      <Select value={source} onValueChange={(value) => onSourceChange(value as SourceFilter)}>
        <SelectTrigger className="h-8 w-[104px] text-xs" aria-label="按来源筛选">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">全部来源</SelectItem>
          <SelectItem value="direct">直接访问</SelectItem>
          <SelectItem value="internal">站内跳转</SelectItem>
          <SelectItem value="search">搜索引擎</SelectItem>
          <SelectItem value="social">社交媒体</SelectItem>
          <SelectItem value="external">外部链接</SelectItem>
        </SelectContent>
      </Select>

      <div className="relative w-full sm:w-52">
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-text-3"
          aria-hidden="true"
        />
        <Input
          value={q}
          onChange={(event) => onQChange(event.target.value)}
          placeholder="搜索访客 / IP / 城市 / 页面…"
          aria-label="搜索访客流水"
          className="h-8 pr-8 pl-8 text-xs"
        />
        {q && (
          <button
            type="button"
            aria-label="清除搜索"
            onClick={() => onQChange('')}
            className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-full p-0.5 text-text-3 hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  )
}
