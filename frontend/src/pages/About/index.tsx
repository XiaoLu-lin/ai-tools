import { Card, EmptyState, MarkdownContent } from '@/components'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { PAGE_WIDTH } from '@/lib/layout'
import { cn } from '@/lib/utils'

export function AboutPage() {
  const { settings } = useSiteSettings()
  usePageTitle('关于')

  return (
    <div className={cn(PAGE_WIDTH, 'py-8')}>
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">关于</h1>
        <p className="mt-1.5 text-sm text-text-2">{settings.subtitle || settings.name}</p>
        <Card className="mt-6 p-5 sm:p-8">
          {settings.aboutContent.trim() ? (
            <MarkdownContent content={settings.aboutContent} />
          ) : (
            <EmptyState text="暂无关于内容" hint="站点介绍正在整理中，敬请期待" />
          )}
        </Card>
      </div>
    </div>
  )
}
