import { resolveCategoryIconComponent } from '@/lib/icon-map'
import { cn } from '@/lib/utils'

interface CategoryIconProps {
  icon?: { type: string; value: string } | null
  /** 尺寸类，默认 size-5 */
  className?: string
}

/** 分类图标：支持 Lucide 白名单图标、图片地址、后端净化后的内联 SVG，其余回退默认图标。 */
export function CategoryIcon({ icon, className }: CategoryIconProps) {
  const boxClass = cn('inline-flex shrink-0 items-center justify-center', className ?? 'size-5')

  if (icon?.type === 'image' && icon.value) {
    return (
      <span className={boxClass}>
        <img
          src={icon.value}
          alt=""
          className="size-full rounded-[4px] object-contain"
          loading="lazy"
        />
      </span>
    )
  }

  if (icon?.type === 'svg' && icon.value) {
    return (
      <span
        className={cn(boxClass, '[&>svg]:size-full')}
        // 后端保存时已按标签/属性白名单净化 SVG
        dangerouslySetInnerHTML={{ __html: icon.value }}
      />
    )
  }

  const Icon = resolveCategoryIconComponent(icon?.type === 'lucide' ? icon.value : undefined)
  return (
    <span className={boxClass}>
      <Icon className="size-full" aria-hidden="true" />
    </span>
  )
}
