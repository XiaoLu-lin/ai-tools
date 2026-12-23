import { Info } from 'lucide-react'
import {
  Card,
  Field,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@/components'
import type { CategoryOption, FormErrors, FormState } from '../../lib/tool-form'
import { ToolIconPicker } from '../ToolIconPicker'

interface BasicInfoSectionProps {
  form: FormState
  errors: FormErrors
  categories: CategoryOption[]
  onChange: <K extends keyof FormState>(key: K, value: FormState[K]) => void
}

/** 工具表单「基本信息」卡片。 */
export function BasicInfoSection({ form, errors, categories, onChange }: BasicInfoSectionProps) {
  return (
    <Card className="p-5 sm:p-6">
      <section aria-labelledby="tool-form-basic">
        <div className="mb-4 flex items-center gap-2 border-b border-border pb-3">
          <span className="flex size-7 items-center justify-center rounded-lg bg-muted text-ring">
            <Info className="size-4" aria-hidden="true" />
          </span>
          <h2 id="tool-form-basic" className="text-sm font-semibold text-foreground">
            基本信息
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="工具名称" htmlFor="tool-name" required error={errors.name}>
            <Input
              id="tool-name"
              value={form.name}
              maxLength={80}
              placeholder="例如：ChatGPT"
              onChange={(e) => onChange('name', e.target.value)}
            />
          </Field>

          <Field label="分类" htmlFor="tool-category" required error={errors.category}>
            <Select
              value={form.category || undefined}
              onValueChange={(value) => onChange('category', value)}
            >
              <SelectTrigger
                id="tool-category"
                aria-invalid={Boolean(errors.category) || undefined}
              >
                <SelectValue placeholder={categories.length ? '请选择分类' : '暂无可选分类'} />
              </SelectTrigger>
              <SelectContent>
                {categories.map((item) => (
                  <SelectItem key={item.slug} value={item.slug}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="访问链接" htmlFor="tool-url" required error={errors.url}>
            <Input
              id="tool-url"
              value={form.url}
              maxLength={500}
              placeholder="https://example.com"
              onChange={(e) => onChange('url', e.target.value)}
            />
          </Field>

          <Field label="演示链接" htmlFor="tool-demo" error={errors.demoUrl}>
            <Input
              id="tool-demo"
              value={form.demoUrl}
              maxLength={500}
              placeholder="可选，https://..."
              onChange={(e) => onChange('demoUrl', e.target.value)}
            />
          </Field>

          <Field
            label="工具简介"
            htmlFor="tool-description"
            required
            error={errors.description}
            hint={`${form.description.trim().length}/500`}
            className="sm:col-span-2"
          >
            <Textarea
              id="tool-description"
              rows={3}
              value={form.description}
              maxLength={500}
              placeholder="一两句话说明这个工具是做什么的、适合谁用"
              onChange={(e) => onChange('description', e.target.value)}
            />
          </Field>

          <Field label="图标 / 配图" error={errors.image} className="sm:col-span-2">
            <ToolIconPicker value={form.image} onChange={(url) => onChange('image', url)} />
          </Field>
        </div>
      </section>
    </Card>
  )
}
