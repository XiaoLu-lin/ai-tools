import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react'
import * as publicApi from '@/api-services/modules/public'
import { useAsyncData } from './useAsyncData'

interface CategoriesValue {
  categories: Htools.PublicCategory[]
  loading: boolean
  reload: () => void
  bySlug: (slug: string) => Htools.PublicCategory | undefined
  labelOf: (slug: string) => string
}

const CategoriesContext = createContext<CategoriesValue | null>(null)

/** 公开分类（未隐藏且至少有 1 个工具），供导航、筛选条、工具卡片取分类名与图标。 */
export function CategoriesProvider({ children }: { children: ReactNode }) {
  const { data, loading, reload } = useAsyncData(async () => {
    const res = await publicApi.getCategories({ showMessage: false })
    return res.data.data ?? []
  }, [])

  const categories = useMemo(() => data ?? [], [data])
  const map = useMemo(() => new Map(categories.map((c) => [c.slug, c])), [categories])
  const bySlug = useCallback((slug: string) => map.get(slug), [map])
  const labelOf = useCallback((slug: string) => map.get(slug)?.label ?? slug, [map])

  const value = useMemo<CategoriesValue>(
    () => ({ categories, loading, reload, bySlug, labelOf }),
    [categories, loading, reload, bySlug, labelOf],
  )

  return <CategoriesContext.Provider value={value}>{children}</CategoriesContext.Provider>
}

export function useCategories(): CategoriesValue {
  const ctx = useContext(CategoriesContext)
  if (!ctx) throw new Error('useCategories 必须在 CategoriesProvider 内使用')
  return ctx
}
