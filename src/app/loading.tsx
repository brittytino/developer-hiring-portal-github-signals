import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[var(--bg)] text-[var(--text)]">
      <Loader2 className="w-10 h-10 animate-spin text-blue-500 mb-4" />
      <h2 className="text-xl font-semibold">Loading...</h2>
      <p className="text-sm text-[var(--muted)] mt-2">Please wait while we prepare your content.</p>
    </div>
  );
}
