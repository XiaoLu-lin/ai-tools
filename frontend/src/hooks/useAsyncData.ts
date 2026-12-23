import { useCallback, useEffect, useState, type DependencyList } from 'react'
import { isCancelled } from '@/utils/request'

interface AsyncDataResult<T> {
  data: T | null
  loading: boolean
  error: unknown
  reload: () => void
}

/**
 * 通用异步数据加载：deps 变化或调用 reload 时重新请求。
 * 请求被去重取消（isCancelled）时直接忽略，不覆盖当前状态。
 */
export function useAsyncData<T>(loader: () => Promise<T>, deps: DependencyList): AsyncDataResult<T> {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<unknown>(null)
  const [version, setVersion] = useState(0)
  const reload = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError(null)
    loader().then(
      (result) => {
        if (!alive) return
        setData(result)
        setLoading(false)
      },
      (err: unknown) => {
        if (!alive || isCancelled(err)) return
        setError(err)
        setLoading(false)
      },
    )
    return () => {
      alive = false
    }
    // loader 每次渲染都是新函数，只按调用方声明的 deps 触发
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version])

  return { data, loading, error, reload }
}
