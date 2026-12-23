import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

/**
 * 首页演示动效的帧循环：按固定节奏在 0..count-1 之间循环。
 * 系统开启「减少动态效果」时停在第一帧，不再切换。
 */
export function useShowcaseStep(count: number, duration: number) {
  const reduceMotion = usePrefersReducedMotion()
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (reduceMotion || count <= 1) return
    const timer = window.setInterval(() => setStep((value) => (value + 1) % count), duration)
    return () => window.clearInterval(timer)
  }, [count, duration, reduceMotion])

  return reduceMotion ? 0 : step % Math.max(count, 1)
}
