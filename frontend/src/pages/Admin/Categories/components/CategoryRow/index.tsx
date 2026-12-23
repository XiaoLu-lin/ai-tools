import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { Button, CategoryIcon, Input, Switch } from '@/components'
import { displayLabelOf, previewIconOf, type DraftItem } from '../../lib/categories'

interface CategoryRowProps {
  item: DraftItem
  index: number
  total: number
  onMove: (index: number, delta: -1 | 1) => void
  onEditIcon: (slug: string) => void
  onRename: (slug: string, label: string) => void
  onToggleHidden: (slug: string, hidden: boolean) => void
  onRemove: (item: DraftItem) => void
}

/** 分类列表单行：排序、图标、名称、隐藏开关与删除。 */
export function CategoryRow({
  item,
  index,
  total,
  onMove,
  onEditIcon,
  onRename,
  onToggleHidden,
  onRemove,
}: CategoryRowProps) {
  const displayName = displayLabelOf(item)
  return (
    <div className="flex flex-wrap items-center gap-2.5 px-3 py-2.5 sm:flex-nowrap sm:gap-3 sm:px-4">
      <div className="flex shrink-0 items-center">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={index === 0}
          aria-label={`上移「${displayName}」`}
          title="上移"
          onClick={() => onMove(index, -1)}
        >
          <ArrowUp className="size-3.5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={index === total - 1}
          aria-label={`下移「${displayName}」`}
          title="下移"
          onClick={() => onMove(index, 1)}
        >
          <ArrowDown className="size-3.5" aria-hidden="true" />
        </Button>
      </div>

      <button
        type="button"
        onClick={() => onEditIcon(item.slug)}
        aria-label={`设置「${displayName}」的图标`}
        title="点击更换图标"
        className="flex size-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-border bg-muted text-ring transition-colors hover:border-input"
      >
        <CategoryIcon icon={previewIconOf(item)} className="size-5" />
      </button>

      <div className="min-w-0 flex-1">
        <Input
          value={item.label}
          maxLength={24}
          placeholder={item.builtinLabel || item.slug}
          aria-label={`「${item.slug}」分类名称`}
          className="h-8 text-[13px]"
          onChange={(e) => onRename(item.slug, e.target.value)}
        />
        <p className="mt-1 truncate text-[11px] text-text-3">
          {item.slug} · {item.count} 个工具
          {item.isCustom ? ' · 自定义' : ''}
          {item.isNew ? ' · 未保存' : ''}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Switch
          checked={item.hidden}
          aria-label={`隐藏「${displayName}」`}
          onCheckedChange={(checked) => onToggleHidden(item.slug, checked)}
        />
        <span className="w-7 text-xs text-text-2">隐藏</span>
      </div>

      {item.isCustom ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`删除「${displayName}」`}
          title="删除分类"
          className="text-text-3 hover:text-destructive"
          onClick={() => onRemove(item)}
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </Button>
      ) : (
        <span className="size-7 shrink-0" aria-hidden="true" />
      )}
    </div>
  )
}
