import { TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react'
import { Card } from '@/components'
import { cn } from '@/lib/utils'
import { formatNumber } from '../../lib/visits'

function DeltaBadge({ value, prev }: { value: number; prev: number }) {
  if (prev === 0) {
    return <span className="text-text-3">{value === 0 ? '与上期持平' : '上期无访问'}</span>
  }
  const pct = Math.round(((value - prev) / prev) * 100)
  if (pct === 0) return <span className="text-text-3">与上期持平</span>
  const up = pct > 0
  const Icon = up ? TrendingUp : TrendingDown
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 font-medium',
        up ? 'text-fall' : 'text-destructive',
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {up ? '+' : '−'}
      {Math.abs(pct)}%
      <span className="ml-0.5 font-normal text-text-3">较上期</span>
    </span>
  )
}

interface MetricCardProps {
  label: string
  value: number
  prev: number
  hint: string
  icon: LucideIcon
}

/** 概览指标卡：数值、图标与较上期变化。 */
export function MetricCard({ label, value, prev, hint, icon: Icon }: MetricCardProps) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-text-2" title={hint}>
          {label}
        </span>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-text-2">
          <Icon className="size-3.5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2.5 text-2xl leading-none font-bold tracking-tight text-foreground tabular-nums">
        {formatNumber(value)}
      </p>
      <p className="mt-2 text-[11px]">
        <DeltaBadge value={value} prev={prev} />
      </p>
    </Card>
  )
}
