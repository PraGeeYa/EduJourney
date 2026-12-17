import { useEffect } from 'react';

// Moves the light on glass surfaces (and the liquid inside buttons) toward the pointer
function useGlassLight() {
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    let frame = 0;
    const onMove = (e) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const el = e.target.closest?.('.glass, .btn-liquid');
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
        el.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
    };
  }, []);
}

// Liquid colour shapes that sit behind the frosted-glass panels.
// `calm` (used inside the app) drifts more slowly, is lighter, and skips the SVG "goo" filter so
// long working sessions stay smooth on older school computers.
export default function LiquidBackground({ calm = false }) {
  useGlassLight();
  if (calm) {
    return (
      <div className="liquid-calm no-print" aria-hidden="true">
        <div className="calm-blob calm-pen" />
        <div className="calm-blob calm-lotus" />
        <div className="calm-blob calm-lagoon" />
        <div className="calm-blob calm-leaf" />
        <div className="grain" />
      </div>
    );
  }
  return (
    <div className="no-print" aria-hidden="true">
      <svg width="0" height="0" className="absolute">
        <filter id="goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="18" result="b" />
          <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -11" />
        </filter>
      </svg>
      <div className="liquid">
        <div className="blob blob-pen" />
        <div className="blob blob-lotus" />
        <div className="blob blob-lagoon" />
        <div className="blob blob-leaf" />
      </div>
      <div className="grain" />
    </div>
  );
}
