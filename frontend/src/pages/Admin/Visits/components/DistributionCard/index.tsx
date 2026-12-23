import type { LucideIcon } from 'lucide-react'
import { Card } from '@/components'
import { formatNumber } from '../../lib/visits'

interface DistributionCardProps {
  title: string
  icon: LucideIcon
  items: Htools.VisitStatsItem[]
  formatKey?: (key: string) => string
  emptyHint: string
}

/** 分布统计卡片：按 PV / UV 展示来源、页面、设备、浏览器、城市等排行。 */
export function DistributionCard({
  title,
  icon: Icon,
  items,
  formatKey,
  emptyHint,
}: DistributionCardProps) {
  const max = Math.max(1, ...items.map((item) => item.pv))
  return (
    <Card className="flex flex-col p-4">
      <div className="flex items-center gap-1.5">
        <Icon className="size-3.5 text-text-3" aria-hidden="true" />
        <h3 className="text-[13px] font-semibold text-foreground">{title}</h3>
        <span className="ml-auto text-[11px] text-text-3">PV / UV</span>
      </div>
      {items.length === 0 ? (
        <p className="flex flex-1 items-center justify-center py-8 text-xs text-text-3">
          {emptyHint}
        </p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {items.map((item) => {
            const label = formatKey ? formatKey(item.key) : item.key || '未知'
            return (
              <li key={item.key || '__empty'}>
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="min-w-0 truncate text-text-2" title={label}>
                    {label}
                  </span>
                  <span className="shrink-0 text-text-3 tabular-nums">
                    <span className="font-medium text-foreground">{formatNumber(item.pv)}</span> /{' '}
                    {formatNumber(item.uv)}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#2f6fb5] to-[#7c5cff]"
                    style={{ width: `${Math.max((item.pv / max) * 100, 3)}%` }}
                  />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
