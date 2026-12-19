'use client';

import { profile } from './profile';
import { useEffect, useRef } from 'react';
import { preloadPortfolio, startReveal } from './portfolioReveal';

function canReveal() {
  return window.matchMedia && window.HTMLImageElement?.prototype.decode &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData;
}

export default function PortfolioLink() {
  const transition = useRef(null);
  const preview = useRef(null);
  const anchor = useRef(null);

  function warm() {
    if (preview.current || transition.current || !canReveal()) return;
    const page = preloadPortfolio(anchor.current.href);
    preview.current = page;
    page.expiry = setTimeout(() => {
      page.dispose();
      preview.current = null;
    }, 20000);
  }

  useEffect(() => {
    // Touchscreens have no hover lead time. Wait until the card is usable.
    let idle;
    const returning = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
    if (!returning && window.matchMedia?.('(pointer: coarse)').matches) {
      idle = window.requestIdleCallback
        ? requestIdleCallback(warm, { timeout: 2000 })
        : setTimeout(warm, 900);
    }
    function reset() {
      if (idle !== undefined) {
        if (window.cancelIdleCallback) cancelIdleCallback(idle);
        else clearTimeout(idle);
      }
      preview.current?.dispose();
      preview.current = null;
      transition.current?.();
      transition.current = null;
    }
    // Keep the outgoing frame intact until the browser replaces the document.
    // A cached document needs cleanup when Back restores it.
    function restore(event) {
      if (event.persisted) reset();
    }
    window.addEventListener('pageshow', restore);
    return () => {
      window.removeEventListener('pageshow', restore);
      reset();
    };
  }, []);

  function visit(event) {
    // Preserve new tabs, context menus and ordinary navigation without JS.
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey ||
        event.metaKey || event.shiftKey || event.altKey) return;
    if (transition.current) {
      event.preventDefault();
      return;
    }
    if (!canReveal()) return;
    let page;
    try {
      page = preview.current ?? preloadPortfolio(event.currentTarget.href);
      clearTimeout(page.expiry);
      preview.current = null;
      const cleanup = startReveal(event.currentTarget, page, () => { transition.current = null; });
      if (!cleanup) return;
      transition.current = cleanup;
      event.preventDefault();
    } catch {
      page?.dispose();
      // If the graphics API is unavailable, leave the anchor untouched.
    }
  }

  return (
    <a ref={anchor} className="primary" href={profile.portfolio}
      onPointerEnter={warm} onFocus={warm} onClick={visit}>
      Visit Portfolio
      <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 18 18 6M7 6h11v11" />
      </svg>
    </a>
  );
}
