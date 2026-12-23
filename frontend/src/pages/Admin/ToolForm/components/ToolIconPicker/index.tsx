import { Check } from 'lucide-react'
import { ImageUpload } from '@/components'
import { DEFAULT_TOOL_ICONS } from '@/lib/default-tool-icons'
import { cn } from '@/lib/utils'
import { isDefaultIconPath } from '@/lib/validation'

interface ToolIconPickerProps {
  value: string
  onChange: (url: string) => void
  disabled?: boolean
}

/** 工具图标选择：内置默认图标点选 + 上传自定义图片，不选时前台回退分类图标。 */
export function ToolIconPicker({ value, onChange, disabled }: ToolIconPickerProps) {
  const activePreset = isDefaultIconPath(value) ? value : ''
  const customValue = value && !activePreset ? value : ''

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs leading-relaxed text-text-3">
          点选一张默认图标，或上传自己的图片；不选时前台按分类图标展示。
        </p>
        {value && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange('')}
            className="shrink-0 cursor-pointer rounded text-xs text-text-2 underline-offset-2 transition-colors hover:text-foreground hover:underline disabled:cursor-not-allowed disabled:opacity-50"
          >
            清除配图
          </button>
        )}
      </div>

      <div role="radiogroup" aria-label="默认图标" className="grid grid-cols-4 gap-2 sm:grid-cols-6">
        {DEFAULT_TOOL_ICONS.map((icon) => {
          const selected = activePreset === icon.src
          return (
            <button
              key={icon.slug}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={icon.label}
              title={icon.label}
              disabled={disabled}
              onClick={() => onChange(icon.src)}
              className={cn(
                'group relative flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border px-1 py-2 transition-all duration-150 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
                selected
                  ? 'border-ring bg-ring/5 ring-2 ring-ring/25'
                  : 'border-border hover:-translate-y-0.5 hover:border-ring/40 hover:bg-hover hover:shadow-sm',
              )}
            >
              <img src={icon.src} alt="" className="size-11 rounded-[10px] shadow-sm" loading="lazy" />
              <span
                className={cn(
                  'text-[11px] leading-none',
                  selected ? 'font-medium text-foreground' : 'text-text-2',
                )}
              >
                {icon.label}
              </span>
              {selected && (
                <span className="absolute top-1 right-1 flex size-4 items-center justify-center rounded-full bg-ring text-white shadow-sm">
                  <Check className="size-2.5" strokeWidth={3} aria-hidden="true" />
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="rounded-lg border border-dashed border-border bg-muted/30 p-3">
        <ImageUpload
          value={customValue}
          onChange={onChange}
          disabled={disabled}
          hint="自定义上传：支持 PNG / JPG / WebP / GIF / ICO，上传后将替换所选默认图标。"
        />
      </div>
    </div>
  )
}
