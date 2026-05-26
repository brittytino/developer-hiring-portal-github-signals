"use client";

import React, { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import './theme-toggle.css';

export const ThemeSwitch = () => {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    // Return a placeholder of similar size to prevent layout shift
    return <div style={{ width: '5.5em', height: '2.75em' }} />;
  }

  const isDark = theme === 'dark';

  const toggleTheme = () => {
    setTheme(isDark ? 'light' : 'dark');
  };

  return (
    <div className="theme scale-[0.6] sm:scale-75 origin-right">
      <label htmlFor="theme" className="theme__label">
        <span className="theme__toggle-wrap">
          <input 
            id="theme" 
            className="theme__toggle" 
            type="checkbox" 
            role="switch" 
            name="theme" 
            checked={isDark}
            onChange={toggleTheme}
          />
          <span className="theme__fill" />
          <span className="theme__icon">
            <span className="theme__icon-part" />
            <span className="theme__icon-part" />
            <span className="theme__icon-part" />
            <span className="theme__icon-part" />
            <span className="theme__icon-part" />
            <span className="theme__icon-part" />
            <span className="theme__icon-part" />
            <span className="theme__icon-part" />
            <span className="theme__icon-part" />
          </span>
        </span>
      </label>
    </div>
  );
};
