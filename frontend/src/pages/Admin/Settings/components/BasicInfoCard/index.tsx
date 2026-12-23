import { Card, Field, ImageUpload, Input } from '@/components'
import type { ScalarFormField, SettingsErrors, SettingsForm } from '../../lib/settings'

interface BasicInfoCardProps {
  form: SettingsForm
  errors: SettingsErrors
  onFieldChange: (key: ScalarFormField, value: string) => void
}

/** 站点设置「基本信息」卡片。 */
export function BasicInfoCard({ form, errors, onFieldChange }: BasicInfoCardProps) {
  return (
    <Card className="flex flex-col gap-4 p-5">
      <div>
        <h2 className="text-sm font-semibold text-foreground">基本信息</h2>
        <p className="mt-0.5 text-xs text-text-3">显示在浏览器标题、页头 Logo 与关于页副标题。</p>
      </div>
      <Field label="站点名称" htmlFor="settings-name" required error={errors.name}>
        <Input
          id="settings-name"
          value={form.name}
          maxLength={40}
          placeholder="例如：AI 工具导航"
          onChange={(e) => onFieldChange('name', e.target.value)}
        />
      </Field>
      <Field
        label="副标题"
        htmlFor="settings-subtitle"
        error={errors.subtitle}
        hint={`${form.subtitle.trim().length}/120，显示在首页首屏与关于页`}
      >
        <Input
          id="settings-subtitle"
          value={form.subtitle}
          maxLength={120}
          placeholder="一句话介绍这个站点"
          onChange={(e) => onFieldChange('subtitle', e.target.value)}
        />
      </Field>
      <Field
        label="站点图标"
        hint="可选，显示在页头 Logo；不上传时使用默认渐变图标。"
      >
        <ImageUpload
          value={form.iconUrl}
          onChange={(url) => onFieldChange('iconUrl', url)}
          hint="建议方形 PNG / WebP / ICO，上传后自动回填地址。"
        />
      </Field>
    </Card>
  )
}
