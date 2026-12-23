import { Card, Field, Input } from '@/components'
import type { ScalarFormField, SettingsErrors, SettingsForm } from '../../lib/settings'

interface HeroCardProps {
  form: SettingsForm
  errors: SettingsErrors
  onFieldChange: (key: ScalarFormField, value: string) => void
}

/** 站点设置「首页首屏（Hero）」卡片，含实时预览。 */
export function HeroCard({ form, errors, onFieldChange }: HeroCardProps) {
  return (
    <Card className="flex flex-col gap-4 p-5">
      <div>
        <h2 className="text-sm font-semibold text-foreground">首页首屏（Hero）</h2>
        <p className="mt-0.5 text-xs text-text-3">
          首页顶部大标题由两行组成，第二行使用蓝紫渐变色。
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="第一行标题" htmlFor="settings-hero-top" error={errors.heroTitleTop}>
          <Input
            id="settings-hero-top"
            value={form.heroTitleTop}
            maxLength={40}
            placeholder="例如：发现好用的"
            onChange={(e) => onFieldChange('heroTitleTop', e.target.value)}
          />
        </Field>
        <Field
          label="第二行标题（渐变高亮）"
          htmlFor="settings-hero-bottom"
          error={errors.heroTitleBottom}
        >
          <Input
            id="settings-hero-bottom"
            value={form.heroTitleBottom}
            maxLength={40}
            placeholder="例如：AI 工具"
            onChange={(e) => onFieldChange('heroTitleBottom', e.target.value)}
          />
        </Field>
      </div>
      <div className="rounded-lg border border-dashed border-border bg-muted/40 px-4 py-5 text-center">
        <p className="text-xs text-text-3">实时预览</p>
        {form.heroTitleTop.trim() || form.heroTitleBottom.trim() ? (
          <p className="mt-2 text-xl font-bold tracking-tight text-foreground">
            {form.heroTitleTop.trim()}
            <span className="bg-gradient-to-r from-[#2f6fb5] to-[#7c5cff] bg-clip-text text-transparent">
              {form.heroTitleBottom.trim()}
            </span>
          </p>
        ) : (
          <p className="mt-2 text-xs text-text-3">填写标题后可在此预览效果</p>
        )}
      </div>
    </Card>
  )
}
