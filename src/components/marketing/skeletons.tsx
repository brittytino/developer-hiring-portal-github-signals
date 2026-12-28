import { cn } from "@/lib/utils";

const S = ({ className }: { className?: string }) => <div className={cn("skeleton", className)} />;

/** Title and a bordered list: job board, applicants, postings. */
export function ListSkeleton({ rows = 5, narrow }: { rows?: number; narrow?: boolean }) {
  return (
    <div className={cn("page", narrow && "max-w-[52rem]")} role="status" aria-label="Loading">
      <div className="mb-8 space-y-3"><S className="h-8 w-44" /><S className="h-5 w-64 max-w-full" /></div>
      <S className="mb-6 h-[50px] rounded-full" />
      <div className="rows">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex gap-4 p-5">
            <S className="h-[46px] w-[46px] shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2.5"><S className="h-5 w-3/5" /><S className="h-4 w-2/5" /><S className="h-4 w-4/5" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Two columns of panels: the home and overview pages. */
export function DashboardSkeleton() {
  return (
    <div className="page" role="status" aria-label="Loading">
      <S className="mb-7 h-9 w-52" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6"><S className="h-80 rounded-2xl" /><S className="h-64 rounded-2xl" /></div>
        <div className="space-y-6"><S className="h-56 rounded-2xl" /><S className="h-64 rounded-2xl" /></div>
      </div>
    </div>
  );
}

/** One role. */
export function JobSkeleton() {
  return (
    <div className="page max-w-[68rem]" role="status" aria-label="Loading">
      <S className="mb-5 h-5 w-28" />
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          <S className="h-[60px] w-[60px] rounded-xl" />
          <S className="mt-5 h-11 w-4/5" /><S className="mt-3 h-6 w-1/3" />
          <div className="mt-10 space-y-3"><S className="h-4" /><S className="h-4" /><S className="h-4 w-4/5" /><S className="h-4 w-3/5" /></div>
        </div>
        <S className="hidden h-72 rounded-2xl lg:block" />
      </div>
    </div>
  );
}
