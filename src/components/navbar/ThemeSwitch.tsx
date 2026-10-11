"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import styles from "./ThemeSwitch.module.css";

export function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className={styles.placeholder} aria-hidden />;
  }

  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Light mode" : "Dark mode"}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={styles.track}
      data-dark={isDark}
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
