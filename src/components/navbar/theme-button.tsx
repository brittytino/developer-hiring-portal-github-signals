"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const noop = () => () => {};

export function ThemeButton({ withLabel, className }: { withLabel?: boolean; className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  // The theme is only known in the browser, so the first render matches the server's light one.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const dark = mounted && resolvedTheme === "dark";
  const Icon = dark ? Sun : Moon;
  const next = dark ? "Light" : "Dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={`Switch to ${next.toLowerCase()} theme`}
      className={cn(withLabel ? "btn btn-ghost btn-sm" : "icon-btn", className)}
    >
      <Icon className={withLabel ? "h-4 w-4" : "h-5 w-5"} strokeWidth={1.8} />
      {withLabel && `Switch to ${next.toLowerCase()}`}
    </button>
  );
}
