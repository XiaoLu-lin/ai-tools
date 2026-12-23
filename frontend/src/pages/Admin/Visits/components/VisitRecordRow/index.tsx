import { Badge, TableCell, TableRow } from '@/components'
import {
  DEVICE_LABELS,
  SOURCE_LABELS,
  deviceIcon,
  formatClock,
  formatGeo,
  formatReferrer,
} from '../../lib/visits'

interface VisitRecordRowProps {
  record: Htools.VisitRecord
  timeZone: string
}

/** 访客流水单行：时间、访客、IP / 归属地、设备、来源与访问页面。 */
export function VisitRecordRow({ record, timeZone }: VisitRecordRowProps) {
  const DeviceIcon = deviceIcon(record.deviceType)
  const geo = formatGeo(record)
  const referrer = formatReferrer(record)
  const sourceLabel = SOURCE_LABELS[record.source] ?? record.source
  const detailTitle = [
    `访客 ID：${record.visitorId}`,
    record.sessionId ? `会话 ID：${record.sessionId}` : '',
    `屏幕：${record.screen || '未知'} · 语言：${record.language || '未知'} · 时区：${record.timezone || '未知'}`,
    `User-Agent：${record.userAgent || '未知'}`,
  ]
    .filter(Boolean)
    .join('\n')
  const sourceVariant =
    record.source === 'search' || record.source === 'social'
      ? 'verified'
      : record.source === 'direct'
        ? 'default'
        : 'outline'

  return (
    <TableRow className="align-top hover:bg-hover/60">
      <TableCell className="px-4 py-2.5 font-mono text-[11px] whitespace-nowrap text-text-2 tabular-nums">
        {formatClock(record.visitedAt, timeZone)}
      </TableCell>
      <TableCell className="px-3 py-2.5 whitespace-nowrap" title={detailTitle}>
        <span className="font-mono text-[11px] text-text-2">#{record.visitorId.slice(0, 8)}</span>
        {record.isNewVisitor && (
          <Badge variant="verified" className="ml-1.5">
            新访客
          </Badge>
        )}
      </TableCell>
      <TableCell className="max-w-[210px] px-3 py-2.5">
        <p className="truncate font-mono text-[11px] text-foreground" title={record.ip || '未知'}>
          {record.ip || '—'}
        </p>
        <p className="mt-0.5 truncate text-[11px] text-text-3" title={geo || '未知归属地'}>
          {geo || '未知归属地'}
        </p>
      </TableCell>
      <TableCell className="px-3 py-2.5 whitespace-nowrap" title={detailTitle}>
        <p className="flex items-center gap-1 text-[12px] text-text-2">
          <DeviceIcon className="size-3.5 shrink-0 text-text-3" aria-hidden="true" />
          <span>
            {record.browser || '未知浏览器'} · {record.os || '未知系统'}
          </span>
        </p>
        <p className="mt-0.5 text-[11px] text-text-3">
          {DEVICE_LABELS[record.deviceType] ?? record.deviceType}
          {record.screen ? ` · ${record.screen.replace('x', '×')}` : ''}
          {record.language ? ` · ${record.language}` : ''}
        </p>
      </TableCell>
      <TableCell className="max-w-[170px] px-3 py-2.5">
        <Badge variant={sourceVariant}>{sourceLabel}</Badge>
        {referrer && (
          <p className="mt-1 truncate text-[11px] text-text-3" title={referrer}>
            {referrer}
          </p>
        )}
      </TableCell>
      <TableCell className="max-w-[220px] px-3 py-2.5">
        <p className="truncate text-xs font-medium text-foreground" title={record.path}>
          {record.path}
        </p>
        {record.title && (
          <p className="mt-0.5 truncate text-[11px] text-text-3" title={record.title}>
            {record.title}
          </p>
        )}
      </TableCell>
    </TableRow>
  )
}
