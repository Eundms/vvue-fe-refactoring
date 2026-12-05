import type { ReactNode } from 'react';
import { cls } from 'utils/cls';

export function Skeleton({ className }: { className: string }) {
  return <span className={cls('block bg-[#edf1f5] motion-safe:animate-pulse', className)} />;
}

export function LoadingRegion({ label, className, children }: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return <div role="status" className={className}>
    <span className="sr-only">{label}</span>
    <div aria-hidden="true">{children}</div>
  </div>;
}
