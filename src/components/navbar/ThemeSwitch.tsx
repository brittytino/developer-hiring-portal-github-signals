"use client";

import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import styles from "./ThemeSwitch.module.css";

export function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className={styles.placeholder} aria-hidden />;
  }

  // On the home screen root route ("/"), force dark appearance and prevent switching to light theme
  const isHome = pathname === "/";
  const isDark = isHome ? true : resolvedTheme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-disabled={isHome}
      aria-label={
        isHome
          ? "Dark theme active on Home screen"
          : isDark
          ? "Switch to light theme"
          : "Switch to dark theme"
      }
      title={
        isHome
          ? "Dark theme active on Home screen"
          : isDark
          ? "Light mode"
          : "Dark mode"
      }
      onClick={() => {
        if (isHome) {
          // On home screen root route, toggle switch cannot switch to light theme
          return;
        }
        setTheme(isDark ? "light" : "dark");
      }}
      className={styles.track}
      data-dark={isDark}
      style={
        isHome
          ? {
              cursor: "default",
              background: "rgba(255, 255, 255, 0.08)",
              borderColor: "rgba(255, 255, 255, 0.15)",
            }
          : undefined
      }
    >
      {/* Faint track icons */}
      <Sun className={`${styles.trackIcon} ${styles.trackIconLeft}`} strokeWidth={2} />
      <Moon className={`${styles.trackIcon} ${styles.trackIconRight}`} strokeWidth={2} />

      <motion.span
        className={styles.thumb}
        initial={false}
        animate={{ x: isDark ? 28 : 0 }}
        transition={{ type: "spring", stiffness: 520, damping: 34, mass: 0.7 }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={isDark ? "moon" : "sun"}
            className={styles.thumbIcon}
            initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            {isDark ? (
              <Moon className="h-3.5 w-3.5" strokeWidth={2.25} />
            ) : (
              <Sun className="h-3.5 w-3.5" strokeWidth={2.25} />
            )}
          </motion.span>
        </AnimatePresence>
      </motion.span>
    </button>
  );
}
