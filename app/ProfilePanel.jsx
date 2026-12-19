'use client';

import Utilities from './Utilities';
import { useEffect, useRef, useState } from 'react';

export default function ProfilePanel({ children, links, details }) {
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const trigger = useRef(null);
  const panel = useRef(null);
  const closeButton = useRef(null);
  const restore = useRef(false);

  useEffect(() => {
    const query = window.matchMedia?.('(max-width: 56rem)');
    const sync = () => setMobile(query?.matches ?? window.innerWidth <= 896);
    sync();
    if (!query?.addEventListener) {
      window.addEventListener('resize', sync);
      return () => window.removeEventListener('resize', sync);
    }
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!open) {
      if (restore.current) trigger.current.focus({ preventScroll: true });
      restore.current = false;
      return;
    }
    restore.current = true;
    panel.current.scrollTop = 0;
    closeButton.current.focus({ preventScroll: true });

    function handleKeys(event) {
      if (mobile && event.key === 'Tab') {
        const first = closeButton.current;
        const last = panel.current.querySelector('nav a:last-child');
        if (document.activeElement === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
      }
    }
    function dismissOutside(event) {
      if (panel.current.contains(event.target) || trigger.current.contains(event.target)) return;
      setOpen(false);
    }
    document.addEventListener('keydown', handleKeys);
    document.addEventListener('click', dismissOutside);
    return () => {
      document.removeEventListener('keydown', handleKeys);
      document.removeEventListener('click', dismissOutside);
    };
  }, [open, mobile]);

  const label = open ? 'Close profile details' : 'Open profile details';
  return (
    <main className="profile" data-open={open}>
      <article aria-labelledby="name" inert={mobile && open}>
        {children}
        <nav aria-label="Profile links">
          {links}
          <button type="button" className="reveal" ref={trigger}
            aria-controls="details" aria-expanded={open} aria-label={label}
            title={label} onClick={() => setOpen(!open)}>
            <svg className="edge-tab" viewBox="0 0 32 64" aria-hidden="true">
              <path d="M7 0H10V64H7Z" fill="var(--card)" />
              <path d="M10 0C10 14 31 10 31 28V36C31 54 10 50 10 64" stroke="var(--line)" />
            </svg>
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m8 4 8 8-8 8" />
            </svg>
          </button>
        </nav>
        <Utilities />
      </article>
      <div className="panel-track">
        <section id="details" className="details" ref={panel}
          role={mobile ? 'dialog' : 'region'} aria-modal={mobile && open ? true : undefined}
          aria-labelledby="details-title" inert={!open}>
          <div className="details-head">
            <h2 id="details-title">More about me</h2>
            <button ref={closeButton} type="button" className="dismiss"
              aria-label="Close details panel" onClick={() => setOpen(false)}>
              <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          {details}
        </section>
      </div>
    </main>
  );
}
