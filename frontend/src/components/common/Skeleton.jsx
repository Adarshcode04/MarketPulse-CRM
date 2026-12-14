import React from 'react';

export function SkeletonBlock({ className = 'h-4 w-full' }) {
  return (
    <div
      className={`rounded-md bg-slate-200/70 dark:bg-[#1B2940] animate-pulse ${className}`}
      aria-hidden="true"
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading business intelligence">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBlock className="h-3.5 w-36" />
          <SkeletonBlock className="h-7 w-64" />
          <SkeletonBlock className="h-3.5 w-80 max-w-full" />
        </div>
        <div className="flex gap-2">
          <SkeletonBlock className="h-8 w-28 rounded-lg" />
          <SkeletonBlock className="h-8 w-32 rounded-lg" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-xl border border-[#E2E8F0] dark:border-[#263449] bg-white dark:bg-[#151F32] p-5 space-y-3"
          >
            <div className="flex justify-between items-center">
              <SkeletonBlock className="h-3.5 w-24" />
              <SkeletonBlock className="h-8 w-8 rounded-lg" />
            </div>
            <SkeletonBlock className="h-8 w-16" />
            <SkeletonBlock className="h-3 w-32" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-xl border border-[#E2E8F0] dark:border-[#263449] bg-white dark:bg-[#151F32] p-5 space-y-4">
          <SkeletonBlock className="h-4 w-40" />
          <SkeletonBlock className="h-56 w-full rounded-lg" />
        </div>
        <div className="lg:col-span-4 rounded-xl border border-[#E2E8F0] dark:border-[#263449] bg-white dark:bg-[#151F32] p-5 space-y-4">
          <SkeletonBlock className="h-4 w-32" />
          <SkeletonBlock className="h-56 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}
