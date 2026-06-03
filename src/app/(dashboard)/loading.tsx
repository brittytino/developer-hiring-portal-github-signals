import { Loader2 } from "lucide-react";

export default function DashboardLoading() {
  return (
    <div className="w-full h-full flex flex-col p-6 animate-pulse space-y-6">
      {/* Header Skeleton */}
      <div className="flex justify-between items-center bg-[var(--surface)] p-6 rounded-2xl border border-[var(--border)]">
        <div className="space-y-3 w-1/3">
          <div className="h-6 w-3/4 bg-[var(--border)] rounded-md"></div>
          <div className="h-4 w-1/2 bg-[var(--border)] rounded-md"></div>
        </div>
        <div className="h-10 w-32 bg-[var(--border)] rounded-xl"></div>
      </div>

      {/* Grid Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="bg-[var(--surface)] p-5 rounded-2xl border border-[var(--border)] h-[280px] flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[var(--border)]"></div>
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-full bg-[var(--border)] rounded"></div>
                  <div className="h-3 w-2/3 bg-[var(--border)] rounded"></div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-3 w-full bg-[var(--border)] rounded"></div>
                <div className="h-3 w-5/6 bg-[var(--border)] rounded"></div>
                <div className="h-3 w-4/6 bg-[var(--border)] rounded"></div>
              </div>
            </div>
            <div className="h-8 w-full bg-[var(--border)] rounded-lg"></div>
          </div>
        ))}
      </div>
    </div>
  );
}
