import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface PaginationProps {
  page: number
  total: number
  limit: number
  onChange: (page: number) => void
  className?: string
}

type PageItem = number | 'ellipsis-left' | 'ellipsis-right'

function buildPages(current: number, totalPages: number): PageItem[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1)
  const pages: PageItem[] = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(totalPages - 1, current + 1)
  if (start > 2) pages.push('ellipsis-left')
  for (let p = start; p <= end; p += 1) pages.push(p)
  if (end < totalPages - 1) pages.push('ellipsis-right')
  pages.push(totalPages)
  return pages
}

export function Pagination({ page, total, limit, onChange, className }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit))
  if (totalPages <= 1) return null

  return (
    <nav aria-label="分页" className={cn('flex items-center justify-center gap-1.5', className)}>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="上一页"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
      </Button>
      {buildPages(page, totalPages).map((item) =>
        typeof item === 'number' ? (
          <Button
            key={item}
            type="button"
            variant={item === page ? 'default' : 'outline'}
            size="icon"
            className="text-xs font-medium"
            aria-label={`第 ${item} 页`}
            aria-current={item === page ? 'page' : undefined}
            onClick={() => item !== page && onChange(item)}
          >
            {item}
          </Button>
        ) : (
          <span key={item} className="px-1 text-xs text-text-3 select-none" aria-hidden="true">
            …
          </span>
        ),
      )}
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="下一页"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        <ChevronRight className="size-4" aria-hidden="true" />
      </Button>
    </nav>
  )
}
