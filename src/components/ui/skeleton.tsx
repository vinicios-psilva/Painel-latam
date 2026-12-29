import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn("skeleton-shimmer rounded-xl", className)}
      {...props}
    />
  );
}

export function RouteSkeletonScreen({ label = "Carregando ambiente..." }: { label?: string }) {
  return (
    <div
      className="fixed inset-0 z-[95] flex min-h-screen w-full flex-col gap-5 bg-background/70 p-3 backdrop-blur-2xl md:p-5 lg:flex-row"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <aside className="hidden w-[264px] shrink-0 flex-col justify-between rounded-2xl border border-border bg-card/80 p-4 lg:flex">
        <div className="flex flex-col items-center gap-3 border-b border-border pb-5">
          <Skeleton className="h-14 w-14 rounded-full" />
          <Skeleton className="h-4 w-36 rounded-lg" />
          <Skeleton className="h-3 w-44 rounded-lg" />
          <Skeleton className="mt-1 h-7 w-20 rounded-lg" />
        </div>
        <div className="my-4 flex flex-1 flex-col gap-2.5">
          <Skeleton className="h-9 w-full rounded-xl" />
          <Skeleton className="ml-4 h-7 w-44 rounded-lg" />
          <Skeleton className="ml-4 h-7 w-40 rounded-lg" />
          <Skeleton className="ml-4 h-7 w-44 rounded-lg" />
          <Skeleton className="mt-2 h-9 w-full rounded-xl" />
          <Skeleton className="h-9 w-full rounded-xl" />
        </div>
        <Skeleton className="h-10 w-full rounded-xl" />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col gap-5">
        <div className="glass-panel flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center md:p-6">
          <div className="space-y-2">
            <Skeleton className="h-3 w-28 rounded-md" />
            <Skeleton className="h-7 w-64 rounded-lg" />
            <Skeleton className="h-3.5 w-80 rounded-md" />
          </div>
          <div className="flex flex-wrap gap-3">
            <Skeleton className="h-14 w-44 rounded-xl" />
            <Skeleton className="h-14 w-44 rounded-xl" />
            <Skeleton className="h-11 w-28 rounded-xl" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="glass-panel space-y-2.5 p-4">
              <Skeleton className="h-3 w-28 rounded-md" />
              <Skeleton className="h-5 w-36 rounded-lg" />
            </div>
          ))}
        </div>

        <div className="glass-panel flex-1 space-y-4 p-5">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-40 rounded-lg" />
            <Skeleton className="h-8 w-24 rounded-xl" />
          </div>
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

export function PainelSkeletonScreen() {
  return (
    <div
      className="fixed inset-0 z-[70] flex min-h-screen w-full flex-col gap-5 overflow-hidden bg-background/75 p-3 backdrop-blur-2xl md:p-5 md:pl-[104px]"
      role="status"
      aria-live="polite"
      aria-label="Carregando indicadores do painel"
    >
      <div className="glass-panel flex flex-col justify-between gap-4 p-5 md:p-6 xl:flex-row xl:items-center">
        <div className="space-y-2">
          <Skeleton className="h-3 w-28 rounded-md" />
          <Skeleton className="h-8 w-72 rounded-lg" />
          <Skeleton className="h-3.5 w-64 rounded-md" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Skeleton className="h-10 w-36 rounded-xl" />
          <Skeleton className="h-14 w-44 rounded-xl" />
          <Skeleton className="h-14 w-44 rounded-xl" />
          <Skeleton className="h-11 w-28 rounded-xl" />
        </div>
        <div className="grid w-full grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="space-y-2 rounded-xl border border-border bg-surface-deep/60 p-3"
            >
              <Skeleton className="h-3 w-28 rounded-md" />
              <Skeleton className="h-4 w-40 rounded-md" />
            </div>
          ))}
        </div>
      </div>

      <div className="glass-panel space-y-4 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-8 rounded-xl" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-24 rounded-md" />
              <Skeleton className="h-3 w-44 rounded-md" />
            </div>
          </div>
          <Skeleton className="h-8 w-20 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7">
          {Array.from({ length: 7 }).map((_, idx) => (
            <Skeleton key={idx} className="h-10 w-full rounded-xl" />
          ))}
        </div>
      </div>

      <div className="glass-panel flex-1 space-y-3 p-5">
        <Skeleton className="h-5 w-48 rounded-lg" />
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function TableRowsSkeleton({ rows = 6, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <div
      className="space-y-2.5 p-4"
      role="status"
      aria-live="polite"
      aria-label="Carregando registros"
    >
      <div
        className="grid gap-3 border-b border-border pb-3"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: cols }).map((_, cIdx) => (
          <Skeleton key={cIdx} className="h-3.5 w-full rounded-md" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div
          key={rIdx}
          className="grid items-center gap-3 py-1.5"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: cols }).map((__, cIdx) => (
            <Skeleton key={cIdx} className="h-4 w-full rounded-lg" />
          ))}
        </div>
      ))}
    </div>
  );
}