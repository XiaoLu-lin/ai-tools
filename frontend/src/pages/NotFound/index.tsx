import { Link } from 'react-router-dom'
import { Button } from '@/components'
import { usePageTitle } from '@/hooks/usePageTitle'
import { PAGE_WIDTH } from '@/lib/layout'
import { cn } from '@/lib/utils'

export function NotFoundPage() {
  usePageTitle('页面不存在')

  return (
    <div className={cn(PAGE_WIDTH, 'py-20')}>
      <div className="flex flex-col items-center gap-3 text-center">
        <p className="bg-gradient-to-r from-[#2f6fb5] to-[#7c5cff] bg-clip-text text-6xl font-bold text-transparent">
          404
        </p>
        <h1 className="text-lg font-semibold text-foreground">页面不存在</h1>
        <p className="text-sm text-text-2">你访问的地址可能有误，或者页面已被移除。</p>
        <Button asChild variant="outline" size="sm" className="mt-2">
          <Link to="/">返回首页</Link>
        </Button>
      </div>
    </div>
  )
}
