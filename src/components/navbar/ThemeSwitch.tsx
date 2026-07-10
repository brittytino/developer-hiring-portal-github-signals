"use client";

import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import styles from './ThemeSwitch.module.css';

export function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className={styles.placeholder} />;
  }

  const isDark = theme === 'dark';

  return (
    <label className={styles.switch} aria-label="Toggle theme">
      <input
        type="checkbox"
        checked={!isDark}
        onChange={(e) => setTheme(e.target.checked ? 'light' : 'dark')}
      />
      <span className={styles.slider} />
    </label>
  );
}
