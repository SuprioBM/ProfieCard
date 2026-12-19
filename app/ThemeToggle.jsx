'use client';

import { useEffect, useState } from 'react';
import { themeKey, systemQuery } from './theme';

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const system = window.matchMedia?.(systemQuery);
    setDark(root.dataset.theme === 'dark');
    if (!system?.addEventListener) return;

    function followSystem() {
      if (root.dataset.manual) return;
      root.dataset.theme = system.matches ? 'dark' : 'light';
      setDark(system.matches);
    }

    system.addEventListener('change', followSystem);
    return () => system.removeEventListener('change', followSystem);
  }, []);

  function toggleTheme() {
    const root = document.documentElement;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    root.dataset.manual = 'true';
    setDark(next === 'dark');
    try {
      localStorage.setItem(themeKey, next);
    } catch {
      // The selection still applies for the current visit.
    }
  }

  return (
    <button type="button" aria-label="Dark mode" aria-pressed={dark}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={toggleTheme}>
      <svg className="icon moon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/>
      </svg>
      <svg className="icon sun" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4"/>
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>
      </svg>
    </button>
  );
}
