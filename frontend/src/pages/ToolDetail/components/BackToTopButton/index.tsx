import { ArrowUp } from 'lucide-react'
import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { cn } from '@/lib/utils'

/** 滚动到一定距离后出现的「回到顶部」悬浮按钮 */
export function BackToTopButton() {
  const reduceMotion = usePrefersReducedMotion()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 480)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })}
      aria-label="回到顶部"
      title="回到顶部"
      aria-hidden={visible ? undefined : true}
      tabIndex={visible ? 0 : -1}
      className={cn(
        'fixed right-4 bottom-5 z-30 inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-border bg-card/90 text-text-2 shadow-lg shadow-black/5 backdrop-blur transition-all duration-200 hover:border-ring/40 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none sm:right-6 sm:bottom-6',
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0',
      )}
    >
      <ArrowUp className="size-4" aria-hidden="true" />
    </button>
  )
}
