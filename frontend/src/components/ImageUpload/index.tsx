import { ImageIcon, Upload, X } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { Spinner } from '@/components/Spinner'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/sonner'
import { uploadsApi } from '@/api-services'
import { cn } from '@/lib/utils'

interface ImageUploadProps {
  value: string
  onChange: (url: string) => void
  hint?: string
  className?: string
  disabled?: boolean
}

const ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/x-icon,.ico'

/** 图片上传控件：选择本地图片 → POST /api/admin/uploads → 回填可访问 URL；也支持直接清除。 */
export function ImageUpload({ value, onChange, hint, className, disabled }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      const res = await uploadsApi.uploadImage(file)
      const url = res.data.data?.url
      if (url) {
        onChange(url)
        toast.success('图片上传成功')
      }
    } catch {
      // 请求层已弹 toast
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className={cn('flex items-start gap-3', className)}>
      <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
        {value ? (
          <img src={value} alt="图片预览" className="size-full object-cover" />
        ) : (
          <ImageIcon className="size-6 text-text-3" aria-hidden="true" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? <Spinner className="size-3.5" /> : <Upload className="size-3.5" aria-hidden="true" />}
            {uploading ? '上传中…' : value ? '更换图片' : '上传图片'}
          </Button>
          {value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled || uploading}
              onClick={() => onChange('')}
            >
              <X className="size-3.5" aria-hidden="true" />
              移除
            </Button>
          )}
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            className="hidden"
            aria-label="选择图片文件"
            onChange={handleFile}
          />
        </div>
        <p className="text-xs leading-relaxed text-text-3">
          {hint ?? '支持 PNG / JPG / WebP / GIF / ICO，上传后自动保存到站点图床。'}
        </p>
        {value && (
          <p className="truncate text-xs text-text-3" title={value}>
            {value}
          </p>
        )}
      </div>
    </div>
  )
}
