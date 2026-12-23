import { ArrowLeft } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { adminCategoriesApi, adminToolsApi, publicApi } from '@/api-services'
import { Button, Card, EmptyState, LoadError, Spinner, toast } from '@/components'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { formatDate } from '@/utils/format'
import { errorStatus } from '@/utils/request'
import { BasicInfoSection, ContentSection, DisplaySection, ToolFormSkeleton } from './components'
import {
  EMPTY_FORM,
  fromTool,
  insertMarkdownSnippet,
  toToolPayload,
  validate,
  type CategoryOption,
  type FormErrors,
  type FormState,
  type MarkdownSnippet,
} from './lib/tool-form'

/** 后台工具新增 / 编辑页：独立整页表单，详细介绍 Markdown 有更充裕的编辑与预览空间。 */
export function AdminToolFormPage() {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  useDocumentTitle(`${editing ? '编辑工具' : '添加工具'} · 管理后台`)

  const state = useAsyncData(async () => {
    const [categoriesRes, toolRes] = await Promise.all([
      adminCategoriesApi.list(),
      id ? publicApi.getTool(id) : Promise.resolve(null),
    ])
    const categories: CategoryOption[] = (categoriesRes.data.data?.items ?? []).map((item) => ({
      slug: item.slug,
      label: item.label,
    }))
    let tool: Htools.Tool | null = null
    if (toolRes) {
      tool = toolRes.data.data?.tool ?? null
      if (!tool) throw new Error('数据为空')
    }
    return { categories, tool }
  }, [id])

  const [form, setForm] = useState<FormState | null>(null)
  const [errors, setErrors] = useState<FormErrors>({})
  const [saving, setSaving] = useState(false)
  const [contentTab, setContentTab] = useState<'edit' | 'preview'>('edit')
  const contentRef = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    if (!state.data) return
    setForm(state.data.tool ? fromTool(state.data.tool) : EMPTY_FORM)
    setErrors({})
    setContentTab('edit')
  }, [state.data])

  const notFound = !state.loading && errorStatus(state.error) === 404

  if (state.loading) return <ToolFormSkeleton />

  if (notFound) {
    return (
      <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col">
        <Card className="flex flex-1 flex-col justify-center overflow-hidden py-10">
          <EmptyState
            text="工具不存在或已删除"
            hint="它可能已被移除，请返回列表查看其他工具"
            action={
              <Button asChild variant="outline" size="sm">
                <Link to="/admin/tools">返回工具管理</Link>
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  if (state.error || !state.data || !form) {
    return (
      <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col">
        <Card className="flex flex-1 flex-col justify-center overflow-hidden py-10">
          <LoadError onRetry={state.reload} />
        </Card>
      </div>
    )
  }

  const { categories, tool } = state.data

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev))
    setErrors((prev) => {
      const field = key === 'tagsText' ? 'tags' : key
      if (!(field in prev)) return prev
      const next = { ...prev }
      delete next[field as keyof FormErrors]
      return next
    })
  }

  function insertMarkdown(snippet: MarkdownSnippet) {
    if (!form) return
    const textarea = contentRef.current
    const value = form.content
    const start = textarea?.selectionStart ?? value.length
    const end = textarea?.selectionEnd ?? value.length
    const { next, selectStart, selectEnd } = insertMarkdownSnippet(value, start, end, snippet)
    update('content', next)
    window.requestAnimationFrame(() => {
      const el = contentRef.current
      if (!el) return
      el.focus()
      el.setSelectionRange(selectStart, selectEnd)
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form) return
    const nextErrors = validate(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const payload = toToolPayload(form)

    setSaving(true)
    try {
      const res = tool
        ? await adminToolsApi.update(tool.id, payload)
        : await adminToolsApi.create(payload)
      const saved = res.data.data?.tool
      if (saved) {
        toast.success(tool ? '工具已更新' : '工具已添加')
        navigate('/admin/tools')
      }
    } catch {
      // 请求层已弹错误提示
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col">
      <Link
        to="/admin/tools"
        className="inline-flex shrink-0 self-start items-center gap-1.5 text-xs text-text-2 transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        返回工具管理
      </Link>

      <div className="mt-3 flex shrink-0 flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-foreground">
            {tool ? '编辑工具' : '添加工具'}
          </h1>
          <p className="mt-1 text-xs text-text-2">
            带 <span className="text-destructive">*</span> 的为必填项，保存后立即在前台生效。
          </p>
        </div>
        {tool && (
          <p className="text-xs text-text-3">
            {tool.name} · 最后更新 {formatDate(tool.updatedAt)}
          </p>
        )}
      </div>

      <form className="mt-5 flex min-h-0 flex-1 flex-col" onSubmit={handleSubmit} noValidate>
        <div className="relative -mx-4 min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-4 [scrollbar-width:thin] sm:mx-0 sm:px-0">
          <BasicInfoSection
            form={form}
            errors={errors}
            categories={categories}
            onChange={update}
          />
          <DisplaySection form={form} errors={errors} onChange={update} />
          <ContentSection
            form={form}
            errors={errors}
            contentRef={contentRef}
            contentTab={contentTab}
            onContentTabChange={setContentTab}
            onContentChange={(value) => update('content', value)}
            onInsertSnippet={insertMarkdown}
          />
        </div>

        <div className="mt-3 -mx-4 flex shrink-0 items-center justify-between gap-3 border-t border-border bg-background px-4 py-3 sm:mx-0 sm:rounded-xl sm:border sm:px-4">
          <span className="hidden text-xs text-text-3 sm:inline">
            {form.content.trim()
              ? '已填写详细介绍，保存后展示在工具详情页'
              : '未填写详细介绍，详情页仅展示简介'}
          </span>
          <div className="ml-auto flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => navigate('/admin/tools')}
            >
              取消
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Spinner className="size-3.5" />}
              {saving ? '保存中…' : '保存'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
