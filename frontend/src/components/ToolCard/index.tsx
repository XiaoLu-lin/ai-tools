import { ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CategoryIcon } from '@/components/CategoryIcon'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { useCategories } from '@/hooks/useCategories'
import { cn } from '@/lib/utils'

interface ToolCardProps {
  tool: Htools.Tool
  className?: string
}

/** 工具卡片：整卡可点进详情（stretched link），右下角「访问」直达外链。 */
export function ToolCard({ tool, className }: ToolCardProps) {
  const { bySlug, labelOf } = useCategories()
  const category = bySlug(tool.category)
  const icon = category?.icon ?? { type: 'lucide', value: 'tags' }
  const visibleTags = tool.tags.slice(0, 3)
  const extraTags = tool.tags.length - visibleTags.length

  return (
    <Card
      className={cn(
        'group relative flex h-full flex-col gap-3 p-4 transition-all duration-200',
        'hover:-translate-y-0.5 hover:border-ring/40 hover:shadow-md',
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
          {tool.image ? (
            <img src={tool.image} alt="" className="size-full object-cover" loading="lazy" />
          ) : (
            <CategoryIcon icon={icon} className="size-5 text-ring" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-[15px] leading-normal font-semibold text-foreground">
              <Link
                to={`/tools/${tool.id}`}
                className="outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:underline"
              >
                {tool.name}
              </Link>
            </h3>
            {tool.featured && (
              <Badge variant="verified" className="shrink-0">
                精选
              </Badge>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-text-3">
            {labelOf(tool.category)}
            {tool.githubLanguage ? ` · ${tool.githubLanguage}` : ''}
          </p>
        </div>
      </div>

      <p className="line-clamp-2 min-h-10 text-[13px] leading-relaxed text-text-2">
        {tool.description}
      </p>

      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {visibleTags.map((tag) => (
            <Badge key={tag} variant="default">
              {tag}
            </Badge>
          ))}
          {extraTags > 0 && <span className="text-[11px] text-text-3">+{extraTags}</span>}
        </div>
        <a
          href={tool.url}
          target="_blank"
          rel="noopener noreferrer"
          className="relative z-10 inline-flex shrink-0 items-center gap-1 text-xs font-medium text-ring hover:underline"
          aria-label={`访问 ${tool.name}`}
        >
          访问
          <ExternalLink className="size-3" aria-hidden="true" />
        </a>
      </div>
    </Card>
  )
}
