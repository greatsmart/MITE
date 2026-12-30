'use client';
import { useEffect, useState } from 'react';
import { MARK } from './Mark';

/** One pen stroke per part of the monogram, in the order a hand would draw them: path, width, start, seconds. */
const STROKES = [
  ['M476 314H780', 44, 0.35, 0.3],
  ['M631 336V936', 60, 0.5, 0.55],
  ['M625 595L512 470L518 640C515 725 450 790 340 824', 88, 0.8, 0.6],
  ['M636 595L760 470L751 936', 88, 1, 0.5],
] as const;

const delay = (seconds: number) => ({ '--d': `${seconds}s` }) as React.CSSProperties;

/**
 * The logo draws itself over the page each time the site is loaded or reloaded. Moving between pages does not
 * replay it. The timing is all CSS, so the page still opens if scripts fail. A tap or a key skips it.
 */
export function Opening() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (done) return;
    const skip = () => setDone(true);
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, [done]);
  if (done) return null;
  return (
    <div className="opening" aria-hidden="true" onClick={() => setDone(true)} onAnimationEnd={(e) => { if (e.target === e.currentTarget) setDone(true); }}>
      <svg viewBox="150 198 826 826">
        <mask id="opening-pen" maskUnits="userSpaceOnUse" x="150" y="198" width="826" height="826">
          {STROKES.map(([d, width, start, time]) => (
            <path key={d} className="opening-line" pathLength={1} d={d} fill="none" stroke="#fff" strokeWidth={width} strokeMiterlimit={10} style={{ ...delay(start), animationDuration: `${time}s` }} />
          ))}
        </mask>
        <g fill="none" stroke="currentColor">
          <circle className="opening-line" pathLength={1} cx="563" cy="611" r="398" strokeWidth="20" transform="rotate(-90 563 611)" />
          <circle className="opening-line" pathLength={1} cx="563" cy="611" r="372" strokeWidth="6" transform="rotate(90 563 611)" style={delay(0.12)} />
        </g>
        <g transform="translate(563 611) scale(0.86) translate(-583 -611)"><path fill="currentColor" d={MARK} mask="url(#opening-pen)" /></g>
      </svg>
      <p>
        {['MITE', 'ORIGINALS'].map((word, w) => (
          <span key={word}>{[...word].map((letter, i) => <span key={i} style={delay(1.05 + (w * 4 + i) * 0.045)}>{letter}</span>)}</span>
        ))}
      </p>
    </div>
  );
}
