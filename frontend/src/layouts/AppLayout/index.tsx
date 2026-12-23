import { Outlet } from 'react-router-dom'
import { CategoriesProvider } from '@/hooks/useCategories'
import { usePageViewTracker } from '@/hooks/usePageViewTracker'
import { SearchDialogProvider } from '@/hooks/useSearchDialog'
import { SiteSettingsProvider } from '@/hooks/useSiteSettings'
import { SiteFooter, SiteHeader } from '../components'

/** 前台布局：站点设置 + 公开分类上下文 + 全局搜索弹窗，吸顶导航 + 内容区 + 页脚。 */
export function AppLayout() {
  usePageViewTracker()
  return (
    <SiteSettingsProvider>
      <CategoriesProvider>
        <SearchDialogProvider>
          <div className="flex min-h-full flex-col">
            <SiteHeader />
            <main className="flex-1 pb-14">
              <Outlet />
            </main>
            <SiteFooter />
          </div>
        </SearchDialogProvider>
      </CategoriesProvider>
    </SiteSettingsProvider>
  )
}
