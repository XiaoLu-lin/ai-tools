import { ListChecks } from 'lucide-react'
import { Card, Field, Input, Label, Switch } from '@/components'
import type { FormErrors, FormState } from '../../lib/tool-form'

interface DisplaySectionProps {
  form: FormState
  errors: FormErrors
  onChange: <K extends keyof FormState>(key: K, value: FormState[K]) => void
}

/** 工具表单「标签与展示设置」卡片。 */
export function DisplaySection({ form, errors, onChange }: DisplaySectionProps) {
  return (
    <Card className="p-5 sm:p-6">
      <section aria-labelledby="tool-form-display">
        <div className="mb-4 flex items-center gap-2 border-b border-border pb-3">
          <span className="flex size-7 items-center justify-center rounded-lg bg-muted text-ring">
            <ListChecks className="size-4" aria-hidden="true" />
          </span>
          <h2 id="tool-form-display" className="text-sm font-semibold text-foreground">
            标签与展示设置
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="标签"
            htmlFor="tool-tags"
            error={errors.tags}
            hint="用逗号分隔，最多 8 个，单个不超过 24 字"
          >
            <Input
              id="tool-tags"
              value={form.tagsText}
              placeholder="例如：对话, 写作, 开源"
              onChange={(e) => onChange('tagsText', e.target.value)}
            />
          </Field>

          <div className="flex items-end pb-1">
            <div className="flex w-full items-center justify-between gap-3 rounded-md border border-border px-3 py-2">
              <div className="min-w-0">
                <Label htmlFor="tool-featured" className="text-foreground">
                  精选工具
                </Label>
                <p className="mt-0.5 text-xs text-text-3">首页「精选」筛选中优先展示</p>
              </div>
              <Switch
                id="tool-featured"
                checked={form.featured}
                onCheckedChange={(checked) => onChange('featured', checked)}
              />
            </div>
          </div>

          <Field label="开发语言" htmlFor="tool-language" error={errors.githubLanguage}>
            <Input
              id="tool-language"
              value={form.githubLanguage}
              maxLength={40}
              placeholder="可选，例如：TypeScript"
              onChange={(e) => onChange('githubLanguage', e.target.value)}
            />
          </Field>

          <Field label="开源协议" htmlFor="tool-license" error={errors.githubLicense}>
            <Input
              id="tool-license"
              value={form.githubLicense}
              maxLength={40}
              placeholder="可选，例如：MIT"
              onChange={(e) => onChange('githubLicense', e.target.value)}
            />
          </Field>
        </div>
      </section>
    </Card>
  )
}
