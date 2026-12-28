import { cn } from "@/lib/utils";

const S = ({ className }: { className?: string }) => <div className={cn("skeleton", className)} />;
const Hero = () => <S className="mb-6 h-[212px] rounded-[26px] sm:rounded-[30px] lg:h-[236px]" />;

function Cards({ count = 6 }: { count?: number }) {
  return (
    <div className="job-grid">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="panel p-5">
          <div className="flex gap-3.5"><S className="h-[52px] w-[52px] shrink-0 rounded-[28%]" /><div className="flex-1 space-y-2.5 pt-1"><S className="h-5 w-4/5" /><S className="h-4 w-2/5" /></div></div>
          <S className="mt-5 h-4 w-3/4" />
          <div className="mt-4 flex gap-2"><S className="h-7 w-16" /><S className="h-7 w-20" /><S className="h-7 w-14" /></div>
          <S className="mt-6 h-5 w-1/3" />
        </div>
      ))}
    </div>
  );
}

/** Banner, filters, cards: the job board and the company directory. */
export function BoardSkeleton() {
  return (
    <div className="page" role="status" aria-label="Loading">
      <Hero />
      <div className="mb-6 flex gap-2 overflow-hidden">{["w-28", "w-32", "w-24", "w-36"].map((w) => <S key={w} className={cn("h-[38px] shrink-0 rounded-full", w)} />)}</div>
      <Cards />
    </div>
  );
}

/** Banner and a list: most signed-in screens. */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="page" role="status" aria-label="Loading">
      <Hero />
      <div className="space-y-3.5">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="panel flex gap-4 p-5">
            <S className="h-[52px] w-[52px] shrink-0 rounded-[28%]" />
            <div className="flex-1 space-y-2.5"><S className="h-5 w-3/5" /><S className="h-4 w-2/5" /><S className="h-4 w-4/5" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Banner, four tiles, two columns: the home and overview pages. */
export function DashboardSkeleton() {
  return (
    <div className="page" role="status" aria-label="Loading">
      <Hero />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <S key={i} className="h-36 rounded-[22px]" />)}</div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <S className="h-96 rounded-[22px]" />
        <S className="h-96 rounded-[22px]" />
      </div>
    </div>
  );
}

/** One role, or one company. */
export function JobSkeleton() {
  return (
    <div className="page max-w-[72rem]" role="status" aria-label="Loading">
      <S className="mb-4 h-5 w-28" />
      <S className="h-[260px] rounded-[26px] sm:h-[290px] sm:rounded-[30px]" />
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <S key={i} className="h-[92px] rounded-[22px]" />)}</div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <S className="h-96 rounded-[22px]" />
        <S className="hidden h-80 rounded-[22px] lg:block" />
      </div>
    </div>
  );
}
