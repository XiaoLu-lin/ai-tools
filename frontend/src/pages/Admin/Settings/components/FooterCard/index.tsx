import { Plus, Trash2 } from 'lucide-react'
import { Button, Card, Field, Input, Label, Textarea } from '@/components'
import {
  MAX_LINKS,
  type LinkRow,
  type ScalarFormField,
  type SettingsErrors,
  type SettingsForm,
} from '../../lib/settings'

interface FooterCardProps {
  form: SettingsForm
  errors: SettingsErrors
  onFieldChange: (key: ScalarFormField, value: string) => void
  onLinkChange: (key: string, patch: Partial<Pick<LinkRow, 'label' | 'url'>>) => void
  onAddLink: () => void
  onRemoveLink: (key: string) => void
}

/** 站点设置「页脚」卡片：描述、版权与外部链接编辑。 */
export function FooterCard({
  form,
  errors,
  onFieldChange,
  onLinkChange,
  onAddLink,
  onRemoveLink,
}: FooterCardProps) {
  return (
    <Card className="flex flex-col gap-4 p-5">
      <div>
        <h2 className="text-sm font-semibold text-foreground">页脚</h2>
        <p className="mt-0.5 text-xs text-text-3">
          站点底部展示的介绍文案、版权信息与外部链接。
        </p>
      </div>
      <Field
        label="页脚描述"
        htmlFor="settings-footer-desc"
        error={errors.footerDescription}
      >
        <Textarea
          id="settings-footer-desc"
          rows={2}
          value={form.footerDescription}
          maxLength={200}
          placeholder="一句话介绍站点"
          onChange={(e) => onFieldChange('footerDescription', e.target.value)}
        />
      </Field>
      <Field
        label="版权文案"
        htmlFor="settings-footer-copyright"
        error={errors.footerCopyright}
      >
        <Input
          id="settings-footer-copyright"
          value={form.footerCopyright}
          maxLength={200}
          placeholder="例如：© 2026 AI 工具导航"
          onChange={(e) => onFieldChange('footerCopyright', e.target.value)}
        />
      </Field>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <Label>页脚链接</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={form.links.length >= MAX_LINKS}
            onClick={onAddLink}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            添加链接
          </Button>
        </div>
        {errors.linksCount && (
          <p className="text-xs text-destructive" role="alert">
            {errors.linksCount}
          </p>
        )}
        {form.links.length === 0 ? (
          <p className="rounded-md border border-dashed border-border px-3 py-4 text-center text-xs text-text-3">
            暂无页脚链接，可添加外部链接（最多 {MAX_LINKS} 条）
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {form.links.map((link, index) => {
              const err = errors.links?.[link.key]
              return (
                <div
                  key={link.key}
                  className="flex flex-col gap-1.5 rounded-md border border-border p-2.5"
                >
                  <div className="flex items-start gap-2">
                    <div className="grid flex-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
                      <Input
                        value={link.label}
                        maxLength={20}
                        placeholder="链接名称（如：GitHub）"
                        aria-label={`第 ${index + 1} 条链接名称`}
                        aria-invalid={Boolean(err?.label) || undefined}
                        onChange={(e) => onLinkChange(link.key, { label: e.target.value })}
                      />
                      <Input
                        value={link.url}
                        maxLength={500}
                        placeholder="https://..."
                        aria-label={`第 ${index + 1} 条链接地址`}
                        aria-invalid={Boolean(err?.url) || undefined}
                        onChange={(e) => onLinkChange(link.key, { url: e.target.value })}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`删除第 ${index + 1} 条链接`}
                      title="删除链接"
                      className="text-text-3 hover:text-destructive"
                      onClick={() => onRemoveLink(link.key)}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                  {(err?.label || err?.url) && (
                    <p className="text-xs text-destructive" role="alert">
                      {[err?.label, err?.url].filter(Boolean).join('；')}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Card>
  )
}
