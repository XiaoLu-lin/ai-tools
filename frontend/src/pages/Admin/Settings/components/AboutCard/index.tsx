import { useState } from 'react'
import { Card, MarkdownContent, Tabs, TabsList, TabsTrigger, Textarea } from '@/components'
import type { ScalarFormField, SettingsErrors, SettingsForm } from '../../lib/settings'

interface AboutCardProps {
  form: SettingsForm
  errors: SettingsErrors
  onFieldChange: (key: ScalarFormField, value: string) => void
}

/** 站点设置「关于页内容」卡片，支持编辑 / 预览切换。 */
export function AboutCard({ form, errors, onFieldChange }: AboutCardProps) {
  const [aboutTab, setAboutTab] = useState('edit')

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-foreground">关于页内容</h2>
          <p className="mt-0.5 text-xs text-text-3">
            支持 Markdown 语法，显示在前台「关于」页面。
          </p>
        </div>
        <Tabs value={aboutTab} onValueChange={setAboutTab}>
          <TabsList>
            <TabsTrigger value="edit">编辑</TabsTrigger>
            <TabsTrigger value="preview">预览</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      {errors.aboutContent && (
        <p className="text-xs text-destructive" role="alert">
          {errors.aboutContent}
        </p>
      )}
      {aboutTab === 'edit' ? (
        <Textarea
          value={form.aboutContent}
          aria-label="关于页内容"
          placeholder="使用 Markdown 编写站点介绍…"
          className="min-h-[280px] font-mono text-[13px] leading-relaxed"
          onChange={(e) => onFieldChange('aboutContent', e.target.value)}
        />
      ) : (
        <div className="min-h-[280px] rounded-md border border-border bg-card p-4">
          {form.aboutContent.trim() ? (
            <MarkdownContent content={form.aboutContent} />
          ) : (
            <p className="text-sm text-text-3">暂无可预览内容</p>
          )}
        </div>
      )}
      <p className="text-right text-xs text-text-3">
        {form.aboutContent.length.toLocaleString()} / 50,000
      </p>
    </Card>
  )
}
