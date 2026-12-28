"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Lock, LockKeyhole, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconTile } from "@/components/ui/stat-tile";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const OFFLINE = "Couldn't reach Crew. Check your connection and try again.";

/** Calls one of our routes and turns any failure into a message to show. */
async function call(url: string, init: RequestInit): Promise<string | null> {
  try {
    const res = await fetch(url, init);
    if (res.ok) return null;
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    return body?.error ?? "Something went wrong. Try again in a minute.";
  } catch {
    return OFFLINE;
  }
}

const sync = () => call("/api/github/sync", { method: "POST" });

export function SyncNow() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setError(null);
    const failure = await sync();
    setBusy(false);
    if (failure) return setError(failure);
    toast.success("GitHub synced");
    router.refresh();
  };

  return (
    <>
      <button type="button" onClick={run} disabled={busy} className="btn btn-scene"><RefreshCw className={busy ? "h-4 w-4 animate-spin" : "h-4 w-4"} />{busy ? "Syncing" : "Sync now"}</button>
      {error && <p role="alert" className="order-last w-full rounded-xl bg-[var(--surface)] px-3 py-2 text-sm font-semibold text-[var(--danger)]">{error}</p>}
    </>
  );
}

/** Optional read-only token, so private repos count too. */
export function PrivateRepos({ connected }: { connected: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const change = async (init: RequestInit, done: string) => {
    setBusy(true);
    setError(null);
    const failure = await call("/api/github/token", init);
    if (failure) {
      setBusy(false);
      return setError(failure);
    }
    // The token is changed at this point, whatever happens to the sync that follows.
    const syncFailure = await sync();
    setBusy(false);
    setOpen(false);
    setToken("");
    if (syncFailure) toast.error(`${done}, but your numbers haven't refreshed yet. ${syncFailure}`);
    else toast.success(done);
    router.refresh();
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    void change({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) }, "Token saved");
  };

  return (
    <section className="panel p-5 sm:p-6">
      <div className="flex items-center gap-3.5"><IconTile icon={connected ? LockKeyhole : Lock} tone={connected ? "mint" : "violet"} /><h2 className="section-title">Private repos</h2></div>
      <p className="mt-3 text-[var(--muted)]">
        {connected
          ? "Counted, using the read-only token you added. Their names are never shown on your profile."
          : "Not counted. Add a read-only token if most of your work is private. Repo names are never shown on your profile."}
      </p>
      <Dialog open={open} onOpenChange={(o) => { if (busy) return; setOpen(o); setError(null); setToken(""); }}>
        <DialogTrigger className="btn btn-ghost mt-4">{connected ? "Remove token" : "Add a token"}</DialogTrigger>
        {connected ? (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Remove your token?</DialogTitle>
              <DialogDescription>Crew deletes it and syncs again with public work only. Your Signal may go down.</DialogDescription>
            </DialogHeader>
            {error && <p role="alert" className="form-error">{error}</p>}
            <DialogFooter>
              <DialogClose className="btn btn-ghost" disabled={busy}>Keep it</DialogClose>
              <Button variant="danger" loading={busy} onClick={() => change({ method: "DELETE" }, "Token removed")}>Remove token</Button>
            </DialogFooter>
          </DialogContent>
        ) : (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Count your private repos</DialogTitle>
              <DialogDescription>Crew reads names, languages, stars and dates. It never reads your code.</DialogDescription>
            </DialogHeader>
            <ol className="list-decimal space-y-2 rounded-2xl bg-[var(--surface-2)] py-4 pl-9 pr-4 text-[var(--text-2)] marker:font-bold marker:text-[var(--blue-ink)]">
              <li>Open <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer" className="link">a new fine-grained token</a> on GitHub.</li>
              <li>Under repository access, choose <strong className="font-semibold text-[var(--text)]">All repositories</strong>.</li>
              <li>Leave permissions at <strong className="font-semibold text-[var(--text)]">Metadata, read-only</strong>. Nothing else is needed.</li>
              <li>Generate it and paste it here.</li>
            </ol>
            <form onSubmit={save} className="space-y-5">
              <div>
                <label htmlFor="github-token" className="label">Token</label>
                <input id="github-token" type="password" className="field" value={token} onChange={(e) => setToken(e.target.value)} placeholder="github_pat_" autoComplete="off" required />
                {error ? <p role="alert" className="form-error mt-2">{error}</p> : <p className="hint">It must belong to the GitHub account you sign in with. You can remove it at any time.</p>}
              </div>
              <DialogFooter>
                <DialogClose className="btn btn-ghost" disabled={busy}>Cancel</DialogClose>
                <Button type="submit" loading={busy}>Save and sync</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}
