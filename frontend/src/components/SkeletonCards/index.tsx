import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function ToolCardSkeleton() {
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="size-11 rounded-lg" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-4/5" />
      <div className="flex items-center justify-between pt-1">
        <div className="flex gap-1.5">
          <Skeleton className="h-4 w-10 rounded-sm" />
          <Skeleton className="h-4 w-12 rounded-sm" />
        </div>
        <Skeleton className="h-3.5 w-8" />
      </div>
    </Card>
  )
}
