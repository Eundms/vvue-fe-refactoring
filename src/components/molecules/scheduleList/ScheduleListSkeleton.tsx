import { LoadingRegion, Skeleton } from '@components/atoms/loading/Skeleton';

export default function ScheduleListSkeleton({ label }: { label: string }) {
  return <LoadingRegion label={label}>
    {Array.from({ length: 3 }, (_, index) => (
      <div key={index} className="flex items-center gap-4 border-b border-gray-200 p-4">
        <Skeleton className="h-7 w-1 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/5 max-w-36 rounded-md" />
          <Skeleton className="h-3 w-1/3 max-w-24 rounded-md" />
        </div>
        <Skeleton className="h-6 w-16 rounded-md" />
      </div>
    ))}
  </LoadingRegion>;
}
