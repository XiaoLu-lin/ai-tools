import { Menu } from 'lucide-react'
import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Button, Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from '@/components'
import { AdminNav } from '../components'

/** 后台布局：桌面固定侧栏 + 移动端抽屉导航。需在登录守卫内使用。 */
export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <aside className="hidden h-full w-56 shrink-0 border-r border-border bg-card md:block">
        <AdminNav />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur md:hidden">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="打开导航菜单"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-4" aria-hidden="true" />
          </Button>
          <span className="text-sm font-semibold">管理后台</span>
        </header>
        <main className="flex min-h-0 flex-1 flex-col overflow-hidden px-4 py-5 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent className="w-64 p-0" aria-describedby={undefined}>
          <SheetHeader className="sr-only">
            <SheetTitle>后台导航</SheetTitle>
          </SheetHeader>
          <SheetBody className="p-0">
            <AdminNav onNavigate={() => setMobileOpen(false)} />
          </SheetBody>
        </SheetContent>
      </Sheet>
    </div>
  )
}
