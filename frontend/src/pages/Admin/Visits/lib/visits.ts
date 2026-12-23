import { Monitor, MonitorSmartphone, Smartphone, Tablet, type LucideIcon } from 'lucide-react'

export const RECORD_PAGE_SIZE = 20
export const STICKY_HEAD = 'sticky top-0 z-10 bg-muted shadow-[inset_0_-1px_0_0_var(--border)]'

export const RANGE_OPTIONS: { value: Htools.VisitRange; label: string }[] = [
  { value: 'today', label: '今天' },
  { value: '7d', label: '近 7 天' },
  { value: '30d', label: '近 30 天' },
]

export const SOURCE_LABELS: Record<string, string> = {
  direct: '直接访问',
  internal: '站内跳转',
  search: '搜索引擎',
  social: '社交媒体',
  external: '外部链接',
}

export const DEVICE_LABELS: Record<string, string> = {
  desktop: '桌面端',
  mobile: '移动端',
  tablet: '平板',
  other: '其他设备',
}

export type DeviceFilter = 'all' | Htools.VisitDeviceType
export type SourceFilter = 'all' | Htools.VisitSourceType

export function formatNumber(value: number): string {
  return value.toLocaleString('zh-CN')
}

export function formatClock(iso: string, timeZone: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  try {
    const parts = new Intl.DateTimeFormat('zh-CN', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date)
    const map: Record<string, string> = {}
    for (const part of parts) map[part.type] = part.value
    return `${(map.hour ?? '00').padStart(2, '0')}:${(map.minute ?? '00').padStart(2, '0')}:${(map.second ?? '00').padStart(2, '0')}`
  } catch {
    return date.toISOString().slice(11, 19)
  }
}

export function shortDate(date: string): string {
  return date.length >= 10 ? date.slice(5) : date
}

export function joinUnique(parts: string[]): string {
  const cleaned = parts.map((part) => part.trim()).filter(Boolean)
  return cleaned.filter((part, index) => index === 0 || part !== cleaned[index - 1]).join(' · ')
}

export function formatCity(key: string): string {
  return key ? joinUnique(key.split('|')) || '未知' : '未知'
}

export function formatGeo(record: Htools.VisitRecord): string {
  const base = joinUnique([record.country, record.province, record.city])
  if (!base) return ''
  return record.isp ? `${base} · ${record.isp}` : base
}

export function formatReferrer(record: Htools.VisitRecord): string {
  if (record.source === 'internal') return record.referrerPath || '站内页面'
  if (!record.referrerHost) return ''
  return `${record.referrerHost}${record.referrerPath}`
}

export function deviceIcon(deviceType: Htools.VisitDeviceType): LucideIcon {
  if (deviceType === 'mobile') return Smartphone
  if (deviceType === 'tablet') return Tablet
  if (deviceType === 'desktop') return Monitor
  return MonitorSmartphone
}

export function rangeLabel(range: Htools.VisitRange): string {
  return RANGE_OPTIONS.find((option) => option.value === range)?.label ?? ''
}
