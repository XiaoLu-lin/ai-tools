import { useSiteSettings } from '@/hooks/useSiteSettings'
import { PAGE_WIDTH } from '@/lib/layout'
import { cn } from '@/lib/utils'

export function SiteFooter() {
  const { settings } = useSiteSettings()
  const copyright =
    settings.footer.copyright || `© ${new Date().getFullYear()} ${settings.name}`

  return (
    <footer className="mt-auto border-t border-border bg-card/40">
      <div
        className={cn(
          PAGE_WIDTH,
          'flex flex-col gap-5 py-8 md:flex-row md:items-start md:justify-between',
        )}
      >
        <div className="max-w-md">
          <p className="text-sm font-semibold text-foreground">{settings.name}</p>
          {settings.footer.description && (
            <p className="mt-1.5 text-xs leading-relaxed text-text-3">
              {settings.footer.description}
            </p>
          )}
        </div>
        {settings.footer.links.length > 0 && (
          <nav aria-label="页脚链接" className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {settings.footer.links.map((link, index) => (
              <a
                key={`${link.url}-${index}`}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-text-2 transition-colors hover:text-foreground"
              >
                {link.label}
              </a>
            ))}
          </nav>
        )}
      </div>
      <div className="border-t border-border">
        <div className={cn(PAGE_WIDTH, 'py-4')}>
          <p className="text-xs text-text-3">{copyright}</p>
        </div>
      </div>
    </footer>
  )
}
