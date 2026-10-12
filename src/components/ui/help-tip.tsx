"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Small "?" button that explains how a feature works. Opens on hover, keyboard focus or
 * tap; closes on Escape, blur or outside click. Rendered in a portal so card overflow
 * never clips it, and repositioned to stay inside the viewport.
 */
export function HelpTip({
  title,
  children,
  className,
  size = 14,
  label,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
  size?: number;
  /** Accessible label; defaults to "How <title> works". */
  label?: string;
}) {
  const id = useId();
  const btnRef = useRef<HTMLButtonElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; placement: "top" | "bottom" }>({
    top: -9999,
    left: -9999,
    placement: "bottom",
  });

  const close = useCallback(() => {
    setOpen(false);
    setPinned(false);
  }, []);

  useLayoutEffect(() => {
    if (!open || !btnRef.current || !tipRef.current) return;
    const place = () => {
      const b = btnRef.current!.getBoundingClientRect();
      const t = tipRef.current!.getBoundingClientRect();
      const margin = 12;
      const below = b.bottom + 8;
      const placement: "top" | "bottom" =
        below + t.height > window.innerHeight - margin && b.top - 8 - t.height > margin ? "top" : "bottom";
      const top = placement === "bottom" ? below : b.top - 8 - t.height;
      const left = Math.min(
        Math.max(margin, b.left + b.width / 2 - t.width / 2),
        window.innerWidth - t.width - margin
      );
      setPos({ top, left, placement });
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!btnRef.current?.contains(target) && !tipRef.current?.contains(target)) close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, close]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        aria-label={label ?? `How ${title.toLowerCase()} works`}
        aria-describedby={open ? id : undefined}
        aria-expanded={open}
        onClick={(e) => {
          // Don't trigger parent links/cards.
          e.preventDefault();
          e.stopPropagation();
          if (pinned) {
            close();
          } else {
            setPinned(true);
            setOpen(true);
          }
        }}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => !pinned && setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => !pinned && setOpen(false)}
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-full text-[var(--muted-2)] transition-colors hover:text-[var(--blue)] focus-visible:text-[var(--blue)] cursor-help align-middle",
          className
        )}
      >
        <HelpCircle style={{ width: size, height: size }} strokeWidth={2.25} />
      </button>
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={tipRef}
            id={id}
            role="tooltip"
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => !pinned && setOpen(false)}
            style={{ top: pos.top, left: pos.left }}
            className="fixed z-[100] w-[min(20rem,calc(100vw-1.5rem))] rounded-xl border border-[var(--border-2)] bg-[var(--surface)] p-3.5 text-left shadow-[var(--shadow-lg)] fade-in"
          >
            <p className="text-[13px] font-semibold text-[var(--text)] mb-1">{title}</p>
            <div className="text-[12.5px] leading-relaxed text-[var(--text-2)] space-y-1.5 font-normal normal-case tracking-normal">
              {children}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
