import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { SearchDialog } from '@/components'

interface SearchDialogContextValue {
  openSearch: () => void
}

const SearchDialogContext = createContext<SearchDialogContextValue | null>(null)

/** 全局搜索弹窗：向任意前台组件提供 openSearch()，并监听 Ctrl+K / ⌘K 快捷键。 */
export function SearchDialogProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const openSearch = useCallback(() => setOpen(true), [])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const value = useMemo(() => ({ openSearch }), [openSearch])

  return (
    <SearchDialogContext.Provider value={value}>
      {children}
      <SearchDialog open={open} onOpenChange={setOpen} />
    </SearchDialogContext.Provider>
  )
}

export function useSearchDialog(): SearchDialogContextValue {
  const context = useContext(SearchDialogContext)
  if (!context) throw new Error('useSearchDialog 必须在 SearchDialogProvider 内使用')
  return context
}
