import { useDocumentTitle } from './useDocumentTitle'
import { useSiteSettings } from './useSiteSettings'

/** 前台页面标题：有页面名时拼成「页面名 - 站点名」，否则用站点名。需在 SiteSettingsProvider 内使用。 */
export function usePageTitle(title?: string): void {
  const { settings } = useSiteSettings()
  useDocumentTitle(title ? `${title} - ${settings.name}` : settings.name)
}
