import { ArrowRight, CornerDownLeft, Search } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { publicApi } from '@/api-services'
import { CategoryIcon } from '@/components/CategoryIcon'
import { Spinner } from '@/components/Spinner'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useCategories } from '@/hooks/useCategories'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { cn } from '@/lib/utils'

interface SearchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const RESULT_LIMIT = 8

/** 顶栏搜索命令面板：输入关键词实时搜索工具，方向键选择、回车打开工具详情。 */
export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const navigate = useNavigate()
  const { bySlug, labelOf } = useCategories()
  const [keyword, setKeyword] = useState('')
  const debouncedKeyword = useDebouncedValue(keyword.trim(), 250)
  const [result, setResult] = useState<{ items: Htools.Tool[]; total: number }>({
    items: [],
    total: 0,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [activeIndex, setActiveIndex] = useState(0)
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])

  // 关闭后清空关键词，下次打开时防抖值已同步为空
  useEffect(() => {
    if (!open) setKeyword('')
  }, [open])

  useEffect(() => {
    if (!open) return
    let alive = true
    setLoading(true)
    setError(false)
    publicApi
      .getTools({ q: debouncedKeyword, limit: RESULT_LIMIT, sort: 'created' })
      .then((res) => {
        if (!alive) return
        const data = res.data.data
        setResult({ items: data?.items ?? [], total: data?.total ?? 0 })
        setActiveIndex(0)
      })
      .catch(() => {
        if (!alive) return
        setError(true)
        setResult({ items: [], total: 0 })
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [open, debouncedKeyword, reloadKey])

  useEffect(() => {
    if (!open) {
      setActiveIndex(0)
      return
    }
    itemRefs.current[activeIndex]?.scrollIntoView?.({ block: 'nearest' })
  }, [activeIndex, open])

  const items = result.items

  function openTool(tool: Htools.Tool) {
    onOpenChange(false)
    navigate(`/tools/${tool.id}`)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // 中文输入法组合输入时不拦截按键
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (items.length > 0) setActiveIndex((index) => (index + 1) % items.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (items.length > 0) setActiveIndex((index) => (index - 1 + items.length) % items.length)
    } else if (event.key === 'Enter') {
      const target = items[activeIndex]
      if (target) {
        event.preventDefault()
        openTool(target)
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-[10%] flex max-h-[min(80dvh,560px)] max-w-xl translate-y-0 flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:top-[12%]"
        onKeyDown={handleKeyDown}
      >
        <DialogTitle className="sr-only">搜索工具</DialogTitle>
        <DialogDescription className="sr-only">
          输入关键词搜索站内工具，按上下方向键选择，回车打开工具详情。
        </DialogDescription>

        <div className="flex shrink-0 items-center gap-2.5 border-b border-border px-4">
          <Search className="size-4 shrink-0 text-text-3" aria-hidden="true" />
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="搜索工具名称、简介或标签…"
            aria-label="搜索工具"
            role="combobox"
            aria-expanded="true"
            aria-controls="search-dialog-results"
            aria-autocomplete="list"
            aria-activedescendant={items.length > 0 ? `search-option-${activeIndex}` : undefined}
            autoComplete="off"
            spellCheck={false}
            autoFocus
            className="h-12 min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-text-3"
          />
          {loading ? (
            <Spinner className="size-4 shrink-0 text-ring" />
          ) : (
            <kbd className="shrink-0 rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[10px] leading-4 text-text-3">
              Esc
            </kbd>
          )}
        </div>

        <div
          id="search-dialog-results"
          role="listbox"
          aria-label="搜索结果"
          className="min-h-0 flex-1 overflow-y-auto p-2"
        >
          {error ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
              <p className="text-sm text-text-2">搜索失败，请检查网络后重试</p>
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                className="cursor-pointer text-xs text-ring hover:underline"
              >
                重试
              </button>
            </div>
          ) : loading && items.length === 0 ? (
            <div className="flex flex-col gap-1 p-1" aria-hidden="true">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex items-center gap-3 px-2.5 py-2.5">
                  <div className="size-9 shrink-0 animate-pulse rounded-lg bg-muted" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-1/3 animate-pulse rounded bg-muted" />
                    <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm text-foreground">
                {debouncedKeyword ? `没有找到与「${debouncedKeyword}」相关的工具` : '还没有收录工具'}
              </p>
              <p className="mt-1.5 text-xs text-text-3">
                {debouncedKeyword
                  ? '换个关键词试试，比如工具名称、简介或标签'
                  : '管理员添加工具后会显示在这里'}
              </p>
            </div>
          ) : (
            <>
              <div className="px-2.5 pt-1 pb-1.5 text-[11px] text-text-3">
                {debouncedKeyword ? `搜索结果 · 共 ${result.total} 个` : '全部工具'}
              </div>
              {items.map((tool, index) => {
                const active = index === activeIndex
                const category = bySlug(tool.category)
                const icon = category?.icon ?? { type: 'lucide', value: 'tags' }
                return (
                  <button
                    key={tool.id}
                    ref={(element) => {
                      itemRefs.current[index] = element
                    }}
                    id={`search-option-${index}`}
                    type="button"
                    role="option"
                    aria-selected={active}
                    tabIndex={-1}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => openTool(tool)}
                    className={cn(
                      'flex w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors',
                      active ? 'bg-muted' : 'hover:bg-muted/60',
                    )}
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-card">
                      {tool.image ? (
                        <img src={tool.image} alt="" className="size-full object-cover" />
                      ) : (
                        <CategoryIcon icon={icon} className="size-4 text-ring" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-medium text-foreground">
                          {tool.name}
                        </span>
                        <span className="shrink-0 text-[11px] text-text-3">
                          {labelOf(tool.category)}
                        </span>
                      </span>
                      <span className="mt-0.5 line-clamp-1 block text-xs text-text-2">
                        {tool.description}
                      </span>
                    </span>
                    <ArrowRight
                      className={cn(
                        'size-4 shrink-0 transition-opacity',
                        active ? 'text-ring opacity-100' : 'opacity-0',
                      )}
                      aria-hidden="true"
                    />
                  </button>
                )
              })}
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-muted/40 px-4 py-2.5 text-[11px] text-text-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-border bg-card px-1 font-sans leading-4">↑</kbd>
              <kbd className="rounded border border-border bg-card px-1 font-sans leading-4">↓</kbd>
              选择
            </span>
            <span className="inline-flex items-center gap-1">
              <CornerDownLeft className="size-3" aria-hidden="true" />
              打开
            </span>
            <span className="hidden items-center gap-1 sm:inline-flex">
              <kbd className="rounded border border-border bg-card px-1 font-sans leading-4">
                Esc
              </kbd>
              关闭
            </span>
          </div>
          <span className="hidden sm:inline">搜索范围：工具名称、简介与标签</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
