import { createContext, useContext, type ReactNode } from 'react'
import * as publicApi from '@/api-services/modules/public'
import { DEFAULT_SITE_SETTINGS } from '@/lib/defaults'
import { useAsyncData } from './useAsyncData'

interface SiteSettingsValue {
  settings: Htools.SiteSettings
  loading: boolean
}

const SiteSettingsContext = createContext<SiteSettingsValue | null>(null)

/** 全站站点设置（站点名、Hero、页脚等）。请求失败时回退默认设置，不阻塞页面渲染。 */
export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const { data, loading } = useAsyncData(async () => {
    const res = await publicApi.getSiteSettings()
    return res.data.data ?? DEFAULT_SITE_SETTINGS
  }, [])
  const settings = data ?? DEFAULT_SITE_SETTINGS
  return (
    <SiteSettingsContext.Provider value={{ settings, loading }}>{children}</SiteSettingsContext.Provider>
  )
}

export function useSiteSettings(): SiteSettingsValue {
  const ctx = useContext(SiteSettingsContext)
  if (!ctx) throw new Error('useSiteSettings 必须在 SiteSettingsProvider 内使用')
  return ctx
}
