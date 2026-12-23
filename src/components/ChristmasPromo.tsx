import { useEffect, useRef, useState } from 'react';
import './ChristmasPromo.css';

const ends = Date.parse('2027-01-01T00:00:00+11:00'); // Sydney midnight
const starts = Date.parse('2026-12-24T00:00:00+11:00');
const seenKey = 'donna-christmas-2026-shown';
const images = [
  { src: '/assets/images/christmas-2026-santa.webp', alt: 'Donna’s IT Solutions wishes you a Merry Christmas and thanks you for your support. Santa holds a green recycling gift.' },
  { src: '/assets/images/christmas-2026-harbour.webp', alt: 'Donna’s IT Solutions wishes you and your family a Merry Christmas. A festive Christmas tree and gifts overlook Sydney Harbour.' },
];

export function ChristmasPromo() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [visible, setVisible] = useState(false);
  const [frame, setFrame] = useState<0 | 1 | 'fade'>(0);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (Date.now() < starts || Date.now() >= ends) return;
    try { if (sessionStorage.getItem(seenKey)) return; } catch { /* Storage may be disabled. */ }
    const timer = window.setTimeout(() => {
      if (Date.now() >= ends || window.location.hash) return;
      setVisible(true);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const el = dialog.current;
    if (!el || typeof el.showModal !== 'function') return;
    el.showModal();
    try { sessionStorage.setItem(seenKey, '1'); } catch { /* Storage may be disabled. */ }
    const expiry = window.setTimeout(() => setVisible(false), Math.max(0, ends - Date.now()));
    return () => { window.clearTimeout(expiry); if (el.open) el.close(); };
  }, [visible]);

  useEffect(() => {
    if (!visible || manual) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fade = window.setTimeout(() => setFrame(reducedMotion ? 1 : 'fade'), 6500);
    const next = window.setTimeout(() => setFrame(1), 7350);
    return () => { window.clearTimeout(fade); window.clearTimeout(next); };
  }, [visible, manual]);

  function select(index: 0 | 1) {
    setManual(true);
    setFrame(index);
  }

  if (!visible) return null;
  return <dialog ref={dialog} className="donna-christmas-dialog" aria-label="Christmas greetings from Donna’s IT Solutions"
    onCancel={event => { event.preventDefault(); setVisible(false); }}
    onClick={event => { if (event.target === event.currentTarget) setVisible(false); }}>
    <div className="donna-christmas-panel">
      <button type="button" className="donna-christmas-close" aria-label="Close Christmas greeting" onClick={() => setVisible(false)}>×</button>
      <div className="donna-christmas-slides">
        {images.map((image, index) => <img key={image.src} src={image.src} alt={image.alt}
          aria-hidden={frame !== index} className={frame === index ? 'is-visible' : ''}
          width="1536" height="1024" decoding="async" />)}
      </div>
      <div className="donna-christmas-controls" aria-label="Select Christmas greeting">
        <button type="button" aria-pressed={frame === 0} onClick={() => select(0)} aria-label="Show Santa greeting">●</button>
        <button type="button" aria-pressed={frame === 1} onClick={() => select(1)} aria-label="Show Sydney Harbour greeting">●</button>
      </div>
    </div>
  </dialog>;
}
