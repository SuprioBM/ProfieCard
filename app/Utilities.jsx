'use client';

import { useEffect, useRef, useState } from 'react';
import { profile } from './profile';
import styles from './Utilities.module.css';

const contact = { href: '/contact.vcf', filename: 'Suprio-Biswas-Mugdha.vcf', label: 'Contact' };
const resume = { href: '/Suprio_Resume.pdf', filename: 'Suprio_Resume.pdf', label: 'Résumé' };

function shareUrl() {
  // Never give another person a development URL or private query parameters.
  const { hostname, origin, pathname } = window.location;
  if (hostname === 'localhost' || hostname.endsWith('.local') ||
      !hostname.includes('.') || /^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
    return profile.portfolio;
  }
  return origin + pathname;
}

async function downloadFile(file) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(file.href, { signal: controller.signal });
    if (!response.ok) throw new Error('File unavailable');
    const blob = await response.blob();
    const prefix = await blob.slice(0, 16).text();
    if (!prefix.startsWith(file === resume ? '%PDF-' : 'BEGIN:VCARD')) {
      throw new Error('Invalid download');
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.filename;
    document.body.append(link);
    try {
      link.click();
    } finally {
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
  } finally {
    clearTimeout(timer);
  }
}

export default function Utilities() {
  const [notice, setNotice] = useState('');
  const [manual, setManual] = useState('');
  const [busy, setBusy] = useState(false);
  const timer = useRef(null);
  const input = useRef(null);
  const shareButton = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (manual) {
      input.current.focus();
      input.current.select();
    }
  }, [manual]);

  function report(text, url = '') {
    clearTimeout(timer.current);
    setManual(url);
    setNotice(text);
    if (!url) timer.current = setTimeout(() => setNotice(''), 4000);
  }

  async function share() {
    if (busy) return;
    setBusy(true);
    const url = shareUrl();
    const data = { title: profile.name, text: profile.name + ' — ' + profile.role, url };
    try {
      try {
        if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
          await navigator.share(data);
          report('Profile sent to the share menu.');
          return;
        }
      } catch (error) {
        if (error?.name === 'AbortError') {
          report('Sharing cancelled.');
          return;
        }
      }
      await navigator.clipboard.writeText(url);
      report('Profile link copied.');
    } catch {
      report('Copy this link manually.', url);
    } finally {
      setBusy(false);
    }
  }

  async function download(event, file) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (busy) {
      event.preventDefault();
      return;
    }
    // Leave the real file link available to older browsers and PDF viewers.
    if (!window.fetch || !window.AbortController || !URL.createObjectURL ||
        !Blob.prototype.text || !('download' in event.currentTarget)) return;
    event.preventDefault();
    setBusy(true);
    report('Preparing ' + file.label.toLowerCase() + '…');
    try {
      await downloadFile(file);
      report(file.label + ' download requested.');
    } catch {
      report(file.label + ' unavailable. Please try again later.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.utilities} role="group" aria-label="Profile actions">
      <a href={contact.href} download={contact.filename} onClick={event => download(event, contact)}>
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="9" cy="7" r="4" /><path d="M2 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2M19 7v6m-3-3h6" />
        </svg>
        Save Contact
      </a>
      <button ref={shareButton} type="button" onClick={share} aria-disabled={busy}>
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="6" cy="12" r="3" /><circle cx="18" cy="5" r="3" /><circle cx="18" cy="19" r="3" />
          <path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4" />
        </svg>
        Share Profile
      </button>
      <a href={resume.href} download={resume.filename} aria-label="Download Résumé" title="Download Résumé (PDF)"
        onClick={event => download(event, resume)}>
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
        </svg>
        Résumé
      </a>
      <div className={styles.feedback} hidden={!notice}>
        <span role="status" aria-live="polite">{notice}</span>
        {manual && (
          <input ref={input} readOnly aria-label="Profile link" value={manual}
            onFocus={event => event.target.select()} onBlur={() => report('')}
            onKeyDown={event => { if (event.key === 'Escape') shareButton.current.focus(); }} />
        )}
      </div>
    </div>
  );
}
