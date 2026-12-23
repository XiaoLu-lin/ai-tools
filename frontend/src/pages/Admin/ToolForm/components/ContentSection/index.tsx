import { BookOpen } from 'lucide-react'
import type { RefObject } from 'react'
import { Card, MarkdownContent, Tabs, TabsList, TabsTrigger, Textarea } from '@/components'
import {
  CONTENT_MAX_LENGTH,
  MARKDOWN_SNIPPETS,
  type FormErrors,
  type FormState,
  type MarkdownSnippet,
} from '../../lib/tool-form'

interface ContentSectionProps {
  form: FormState
  errors: FormErrors
  contentRef: RefObject<HTMLTextAreaElement | null>
  contentTab: 'edit' | 'preview'
  onContentTabChange: (tab: 'edit' | 'preview') => void
  onContentChange: (value: string) => void
  onInsertSnippet: (snippet: MarkdownSnippet) => void
}

/** 工具表单「详细介绍（Markdown）」卡片，支持编辑 / 预览与快捷插入。 */
export function ContentSection({
  form,
  errors,
  contentRef,
  contentTab,
  onContentTabChange,
  onContentChange,
  onInsertSnippet,
}: ContentSectionProps) {
  return (
    <Card className="p-5 sm:p-6">
      <section aria-labelledby="tool-form-content">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-muted text-ring">
              <BookOpen className="size-4" aria-hidden="true" />
            </span>
            <h2 id="tool-form-content" className="text-sm font-semibold text-foreground">
              详细介绍（Markdown）
            </h2>
          </div>
          <Tabs
            value={contentTab}
            onValueChange={(value) => onContentTabChange(value as 'edit' | 'preview')}
          >
            <TabsList>
              <TabsTrigger value="edit">编辑</TabsTrigger>
              <TabsTrigger value="preview">预览</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        <p className="text-xs text-text-3">
          支持 Markdown 语法，展示在工具详情页正文区域；留空则详情页只展示简介。
        </p>

        {errors.content && (
          <p className="mt-1.5 text-xs text-destructive" role="alert">
            {errors.content}
          </p>
        )}

        {contentTab === 'edit' ? (
          <div className="mt-2 overflow-hidden rounded-md border border-input bg-background transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
            <div
              role="toolbar"
              aria-label="Markdown 快捷插入"
              className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/50 px-2 py-1.5"
            >
              {MARKDOWN_SNIPPETS.map((snippet) => (
                <button
                  key={snippet.label}
                  type="button"
                  title={snippet.title}
                  onClick={() => onInsertSnippet(snippet)}
                  className="cursor-pointer rounded px-2 py-1 text-xs text-text-2 transition-colors hover:bg-card hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
                >
                  {snippet.label}
                </button>
              ))}
            </div>
            <Textarea
              id="tool-content"
              ref={contentRef}
              rows={18}
              value={form.content}
              aria-label="详细介绍（Markdown）"
              placeholder={'## 工具介绍\n\n- 核心功能\n- 适用场景\n- 使用建议'}
              className="min-h-[420px] rounded-none border-0 bg-transparent font-mono text-[13px] leading-relaxed focus-visible:border-0 focus-visible:ring-0"
              onChange={(e) => onContentChange(e.target.value)}
            />
          </div>
        ) : (
          <div className="mt-2 min-h-[466px] rounded-md border border-border bg-card p-5">
            {form.content.trim() ? (
              <MarkdownContent content={form.content} />
            ) : (
              <p className="text-sm text-text-3">暂无可预览内容</p>
            )}
          </div>
        )}

        <p className="mt-1.5 text-right text-xs text-text-3">
          {form.content.length.toLocaleString()} / {CONTENT_MAX_LENGTH.toLocaleString()}
        </p>
      </section>
    </Card>
  )
}
