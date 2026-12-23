import { useEffect, useState, type FormEvent } from 'react'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  Input,
} from '@/components'
import { CUSTOM_SLUG_PATTERN } from '../../lib/categories'

interface AddCategoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  existingSlugs: string[]
  onAdd: (slug: string, label: string) => void
}

/** 新增自定义分类弹窗。 */
export function AddCategoryDialog({
  open,
  onOpenChange,
  existingSlugs,
  onAdd,
}: AddCategoryDialogProps) {
  const [slug, setSlug] = useState('')
  const [label, setLabel] = useState('')
  const [errors, setErrors] = useState<{ slug?: string; label?: string }>({})

  useEffect(() => {
    if (!open) return
    setSlug('')
    setLabel('')
    setErrors({})
  }, [open])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextSlug = slug.trim()
    const nextLabel = label.trim()
    const nextErrors: { slug?: string; label?: string } = {}
    if (!nextSlug) nextErrors.slug = '请输入分类标识'
    else if (nextSlug.length > 48) nextErrors.slug = '分类标识不能超过 48 个字符'
    else if (!CUSTOM_SLUG_PATTERN.test(nextSlug)) {
      nextErrors.slug = '分类标识只能包含字母、数字、空格、下划线和连字符，且以字母开头'
    } else if (existingSlugs.some((item) => item.toLowerCase() === nextSlug.toLowerCase())) {
      nextErrors.slug = '该分类标识已存在，请更换'
    }
    if (!nextLabel) nextErrors.label = '请输入分类名称'
    else if (nextLabel.length > 24) nextErrors.label = '分类名称不能超过 24 个字符'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return
    onAdd(nextSlug, nextLabel)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>新增分类</DialogTitle>
          <DialogDescription>
            分类标识用于工具归属与链接参数，保存后不可修改；名称与图标可随时调整。
          </DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <Field
            label="分类标识（slug）"
            htmlFor="new-category-slug"
            required
            error={errors.slug}
            hint="例如：AI Writing；以字母开头，可含数字、空格、下划线、连字符"
          >
            <Input
              id="new-category-slug"
              value={slug}
              maxLength={48}
              placeholder="以字母开头，最多 48 个字符"
              onChange={(e) => {
                setSlug(e.target.value)
                setErrors((prev) => ({ ...prev, slug: undefined }))
              }}
            />
          </Field>
          <Field
            label="分类名称"
            htmlFor="new-category-label"
            required
            error={errors.label}
            hint="1–24 个字符，显示在前台筛选条与工具卡片上"
          >
            <Input
              id="new-category-label"
              value={label}
              maxLength={24}
              placeholder="例如：AI 写作"
              onChange={(e) => {
                setLabel(e.target.value)
                setErrors((prev) => ({ ...prev, label: undefined }))
              }}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button type="submit">添加</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
