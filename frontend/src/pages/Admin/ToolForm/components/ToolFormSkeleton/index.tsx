import { Card, Skeleton } from '@/components'

export function ToolFormSkeleton() {
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col">
      <Skeleton className="h-4 w-24 shrink-0" />
      <Skeleton className="mt-4 h-6 w-32 shrink-0" />
      <div className="mt-5 flex min-h-0 flex-1 flex-col gap-5 overflow-hidden">
        <Card className="shrink-0 space-y-4 p-6">
          <Skeleton className="h-5 w-24" />
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-9 w-full" />
            ))}
          </div>
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-24 w-full" />
        </Card>
        <Card className="shrink-0 p-6">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="mt-4 h-48 w-full" />
        </Card>
      </div>
    </div>
  )
}
