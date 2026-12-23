import { Card, Skeleton } from '@/components'

export function SettingsSkeleton() {
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col">
      <Skeleton className="h-6 w-32 shrink-0" />
      <div className="mt-5 flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
        <Card className="flex shrink-0 flex-col gap-4 p-5">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-20 w-full" />
        </Card>
        <Card className="shrink-0 p-5">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="mt-4 h-24 w-full" />
        </Card>
        <Card className="shrink-0 p-5">
          <Skeleton className="h-[280px] w-full" />
        </Card>
      </div>
    </div>
  )
}
