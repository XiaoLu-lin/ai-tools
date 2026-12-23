import { EmptyState } from '@/components'
import { cn } from '@/lib/utils'
import { shortDate } from '../../lib/visits'

/** 访问趋势柱状图：PV 与 UV 双柱对比，支持 1 天到 30 天。 */
export function TrendChart({ points }: { points: Htools.VisitDailyPoint[] }) {
  if (points.length === 0) return <EmptyState text="暂无趋势数据" />
  const max = Math.max(1, ...points.map((point) => Math.max(point.pv, point.uv)))
  const ticks = [max, Math.round(max / 2), 0]
  const labelEvery = points.length > 10 ? 5 : 1
  const barWidth = points.length === 1 ? 'max-w-[56px]' : points.length <= 7 ? 'max-w-[18px]' : 'max-w-[12px]'

  return (
    <div>
      <div className="flex items-center gap-4 text-[11px] text-text-3">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px] bg-[#2f6fb5]" aria-hidden="true" />
          页面浏览 PV
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px] bg-[#7c5cff]" aria-hidden="true" />
          独立访客 UV
        </span>
      </div>

      <div className="relative mt-4 h-44 pl-7">
        {ticks.map((tick, index) => (
          <div
            key={index}
            className="absolute right-0 left-7 border-t border-dashed border-border"
            style={{ top: `${(index / 2) * 100}%` }}
            aria-hidden="true"
          >
            <span className="absolute top-0 -left-7 w-6 -translate-y-1/2 text-right text-[10px] text-text-3 tabular-nums">
              {tick}
            </span>
          </div>
        ))}
        <div className="relative flex h-full items-end gap-1">
          {points.map((point) => (
            <div
              key={point.date}
              className="group flex h-full flex-1 items-end justify-center gap-[3px] rounded-t-md transition-colors hover:bg-muted/60"
              title={`${point.date}\nPV ${point.pv} · UV ${point.uv} · 会话 ${point.sessions} · 新访客 ${point.newVisitors}`}
            >
              <div
                className={cn('w-full rounded-t-[3px] bg-[#2f6fb5]', barWidth)}
                style={{ height: point.pv > 0 ? `${Math.max((point.pv / max) * 100, 2)}%` : '0%' }}
              />
              <div
                className={cn('w-full rounded-t-[3px] bg-[#7c5cff]', barWidth)}
                style={{ height: point.uv > 0 ? `${Math.max((point.uv / max) * 100, 2)}%` : '0%' }}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-1.5 flex gap-1 pl-7" aria-hidden="true">
        {points.map((point, index) => {
          const show =
            points.length === 1 || index === 0 || (points.length - 1 - index) % labelEvery === 0
          return (
            <span
              key={point.date}
              className="flex-1 text-center text-[10px] whitespace-nowrap text-text-3 tabular-nums"
            >
              {show ? shortDate(point.date) : ''}
            </span>
          )
        })}
      </div>
    </div>
  )
}
