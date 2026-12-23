import { Skeleton } from '@/components'

export function VisitsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[106px] rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-[250px] rounded-lg" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-[200px] rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-[320px] rounded-lg" />
    </div>
  )
}
