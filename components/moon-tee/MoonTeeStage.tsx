'use client';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { TeeScene } from './scene';
import { VIEWS, type ViewName } from './views';

const names = Object.keys(VIEWS) as ViewName[];

export function MoonTeeStage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const tee = useRef<TeeScene | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [view, setView] = useState<ViewName | null>('front');

  useEffect(() => {
    let left = false;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    import('./scene')
      .then(({ startTee }) => startTee(canvas.current!, calm, setView))
      .then((made) => {
        if (left) return made.stop();
        tee.current = made;
        setState('ready');
      })
      .catch(() => { if (!left) setState('failed'); });
    return () => { left = true; tee.current?.stop(); tee.current = null; };
  }, []);

  const keys = (e: React.KeyboardEvent) => {
    const act = { ArrowLeft: () => tee.current?.turn(-30), ArrowRight: () => tee.current?.turn(30), '+': () => tee.current?.zoom(0.75), '=': () => tee.current?.zoom(0.75), '-': () => tee.current?.zoom(1.33) }[e.key];
    if (act) { e.preventDefault(); act(); }
  };

  return (
    <div className="tee-stage" data-state={state}>
      <div className="tee-moon" aria-hidden="true" />
      <Image className="tee-still" src="/moon-tee/still-2.webp" alt="" width={1400} height={1120} priority sizes="(min-width: 800px) 70vw, 130vw" />
      <canvas
        ref={canvas} tabIndex={state === 'ready' ? 0 : -1} onKeyDown={keys} role="img"
        aria-label="3D model of the moon tee. Drag to turn it, or use the left and right arrow keys."
      />
      <div className="tee-bar">
        <p aria-live="polite">
          {state === 'failed' ? 'The 3D view could not open on this device, so here is a still picture.'
            : state === 'loading' ? 'Opening the 3D view.'
              : view ? VIEWS[view].note : 'Drag to turn it. Pick a detail to look closer.'}
        </p>
        <div className="tee-views" role="group" aria-label="Look at">
          {names.map((n) => (
            <button key={n} type="button" aria-pressed={view === n} disabled={state !== 'ready'} onClick={() => { setView(n); tee.current?.show(n); }}>
              {VIEWS[n].label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
