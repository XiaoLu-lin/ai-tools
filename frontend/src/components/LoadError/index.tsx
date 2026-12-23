import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/button'

interface LoadErrorProps {
  message?: string
  onRetry?: () => void
  className?: string
}

/** 加载失败占位：默认提示 + 重试按钮。 */
export function LoadError({ message = '加载失败，请稍后重试', onRetry, className }: LoadErrorProps) {
  return (
    <EmptyState
      tone="danger"
      text={message}
      className={className}
      action={
        onRetry ? (
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            重新加载
          </Button>
        ) : undefined
      }
    />
  )
}
