import { Plus, Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import { adminCategoriesApi } from '@/api-services'
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  LoadError,
  Skeleton,
  Spinner,
  toast,
} from '@/components'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { AddCategoryDialog, CategoryRow, IconEditorDialog } from './components'
import {
  buildSavePayload,
  createDraftItem,
  displayLabelOf,
  fromAdmin,
  validateDraft,
  type DraftItem,
} from './lib/categories'

export function AdminCategoriesPage() {
  useDocumentTitle('分类与图标 · 管理后台')

  const state = useAsyncData(async () => {
    const res = await adminCategoriesApi.list()
    return res.data.data?.items ?? []
  }, [])

  const [draft, setDraft] = useState<DraftItem[]>([])
  const [removedSlugs, setRemovedSlugs] = useState<string[]>([])
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [iconTargetSlug, setIconTargetSlug] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DraftItem | null>(null)

  useEffect(() => {
    if (!state.data) return
    setDraft(state.data.map(fromAdmin))
    setRemovedSlugs([])
    setDirty(false)
  }, [state.data])

  useEffect(() => {
    if (!dirty) return
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  function mutate(updater: (items: DraftItem[]) => DraftItem[]) {
    setDraft(updater)
    setDirty(true)
  }

  function move(index: number, delta: -1 | 1) {
    const target = index + delta
    if (target < 0 || target >= draft.length) return
    mutate((items) => {
      const next = [...items]
      const current = next[index]
      next[index] = next[target]
      next[target] = current
      return next
    })
  }

  function rename(slug: string, label: string) {
    mutate((items) => items.map((it) => (it.slug === slug ? { ...it, label } : it)))
  }

  function toggleHidden(slug: string, hidden: boolean) {
    mutate((items) => items.map((it) => (it.slug === slug ? { ...it, hidden } : it)))
  }

  function handleAdd(slug: string, label: string) {
    mutate((items) => [...items, createDraftItem(slug, label)])
  }

  function handleIconSave(iconType: Htools.CategoryIconType, iconValue: string) {
    if (!iconTargetSlug) return
    const slug = iconTargetSlug
    mutate((items) =>
      items.map((item) => (item.slug === slug ? { ...item, iconType, iconValue } : item)),
    )
    setIconTargetSlug(null)
  }

  function requestRemove(item: DraftItem) {
    if (item.isNew) {
      mutate((items) => items.filter((it) => it.slug !== item.slug))
      return
    }
    if (item.count > 0) {
      toast.error(`分类「${displayLabelOf(item)}」下还有 ${item.count} 个工具，无法删除`)
      return
    }
    setDeleteTarget(item)
  }

  function confirmRemove() {
    if (!deleteTarget) return
    const slug = deleteTarget.slug
    mutate((items) => items.filter((it) => it.slug !== slug))
    setRemovedSlugs((prev) => (prev.includes(slug) ? prev : [...prev, slug]))
    setDeleteTarget(null)
  }

  async function handleSave() {
    const error = validateDraft(draft)
    if (error) {
      toast.error(error)
      return
    }

    setSaving(true)
    try {
      const res = await adminCategoriesApi.save(buildSavePayload(draft, removedSlugs))
      const items = res.data.data?.items
      if (items) {
        setDraft(items.map(fromAdmin))
        setRemovedSlugs([])
        setDirty(false)
        toast.success('分类设置已保存')
      }
    } catch {
      // 请求层已弹错误提示（例如分类下仍有工具无法删除）
    } finally {
      setSaving(false)
    }
  }

  const iconTarget = iconTargetSlug
    ? (draft.find((item) => item.slug === iconTargetSlug) ?? null)
    : null

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col">
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-foreground">分类与图标</h1>
          <p className="mt-1 text-xs leading-relaxed text-text-2">
            调整名称、图标、显示顺序与显隐；内置分类名称留空则使用默认名称。修改后点击「保存更改」生效。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" onClick={() => setAddOpen(true)}>
            <Plus className="size-4" aria-hidden="true" />
            新增分类
          </Button>
          <Button type="button" disabled={!dirty || saving} onClick={handleSave}>
            {saving ? (
              <Spinner className="size-3.5" />
            ) : (
              <Save className="size-3.5" aria-hidden="true" />
            )}
            {saving ? '保存中…' : '保存更改'}
          </Button>
        </div>
      </div>

      {state.error ? (
        <LoadError
          className="mt-5 flex flex-1 flex-col justify-center"
          onRetry={state.reload}
        />
      ) : state.loading ? (
        <Card className="mt-5 flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-10 w-full shrink-0" />
          ))}
        </Card>
      ) : (
        <Card className="mt-5 flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="relative min-h-0 flex-1 divide-y divide-border overflow-y-auto [scrollbar-width:thin]">
            {draft.length === 0 && (
              <EmptyState
                className="flex flex-1 flex-col justify-center"
                text="暂无分类"
                hint="点击右上方「新增分类」创建第一个分类"
              />
            )}
            {draft.map((item, index) => (
              <CategoryRow
                key={item.slug}
                item={item}
                index={index}
                total={draft.length}
                onMove={move}
                onEditIcon={setIconTargetSlug}
                onRename={rename}
                onToggleHidden={toggleHidden}
                onRemove={requestRemove}
              />
            ))}
          </div>
        </Card>
      )}

      <AddCategoryDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        existingSlugs={draft.map((item) => item.slug)}
        onAdd={handleAdd}
      />

      {iconTarget && (
        <IconEditorDialog
          key={iconTarget.slug}
          item={iconTarget}
          onClose={() => setIconTargetSlug(null)}
          onSave={handleIconSave}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title="删除分类"
        description={
          deleteTarget
            ? `确定删除分类「${displayLabelOf(deleteTarget)}」吗？点击「保存更改」后生效。`
            : undefined
        }
        confirmText="删除"
        destructive
        onConfirm={confirmRemove}
      />
    </div>
  )
}
