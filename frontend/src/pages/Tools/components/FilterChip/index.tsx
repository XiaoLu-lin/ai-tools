import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface FilterChipProps {
  active: boolean
  onClick: () => void
  children: ReactNode
  className?: string
}

/** 圆角胶囊筛选按钮（工具导航分类筛选条）。 */
export function FilterChip({ active, onClick, children, className }: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors',
        active
          ? 'border-primary bg-primary font-medium text-primary-foreground'
          : 'border-border bg-card text-text-2 hover:border-input hover:text-foreground',
        className,
      )}
    >
      {children}
    </button>
  )
}
