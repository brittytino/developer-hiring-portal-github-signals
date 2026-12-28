"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/** Unread messages, checked on every page change and once a minute while the tab is visible. */
export function useUnread(enabled: boolean) {
  const pathname = usePathname();
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/messages/unread").then((r) => (r.ok ? r.json() : null)).then((d) => { if (live && d) setCount(d.count); }).catch(() => {});
    };
    load();
    const timer = setInterval(load, 60_000);
    window.addEventListener("crew:messages-read", load);
    document.addEventListener("visibilitychange", load);
    return () => { live = false; clearInterval(timer); window.removeEventListener("crew:messages-read", load); document.removeEventListener("visibilitychange", load); };
  }, [enabled, pathname]);
  return enabled ? count : 0;
}
