'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { askNavon } from '@/app/navon/actions';
import type { NavonPiece } from '@/lib/navon';
import { naira } from '@/lib/format';
import { STARTERS } from '@/lib/navon-starters';
import { waLink } from '@/lib/whatsapp';

type Line = { who: 'you' | 'navon'; text: string; pieces?: NavonPiece[] };

export function Navon({ draft, training, whatsapp }: { draft: string; training: boolean; whatsapp: string }) {
  const [lines, setLines] = useState<Line[]>([]);
  const [text, setText] = useState(draft);
  const [keep, setKeep] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (lines.length) end.current?.scrollIntoView({ block: 'nearest' }); }, [lines, busy]);

  async function ask(question: string) {
    const asked = question.trim();
    if (!asked || busy) return;
    const before = lines;
    const now: Line[] = [...before, { who: 'you', text: asked }];
    setLines(now); setText(''); setError(''); setBusy(true);
    const said = await askNavon(now.map(({ who, text }) => ({ who, text })), training && keep)
      .catch(() => ({ error: 'The question wasn’t sent. Check your connection and try again.' }));
    if ('error' in said) { setLines(before); setText(asked); setError(said.error); }
    else setLines([...now, { who: 'navon', ...said }]);
    setBusy(false);
  }
  function submit(e: FormEvent) { e.preventDefault(); void ask(text); }

  return (
    <>
      {!lines.length && <ul className="chips starters">{STARTERS.map((s) => <li key={s}><button type="button" className="button plain small" onClick={() => ask(s)}>{s}</button></li>)}</ul>}
      <ol className="navon-lines" aria-live="polite">
        {lines.map((l, i) => (
          <li key={i} data-who={l.who}>
            <p><span className="vh">{l.who === 'you' ? 'You: ' : 'Navon: '}</span>{l.text}</p>
            {Boolean(l.pieces?.length) && (
              <ul className="navon-pieces">{l.pieces!.map((p) => (
                <li key={p.slug}><Link href={`/collection/${p.slug}`}>
                  {p.image && <Image className="thumb" src={p.image} alt="" width={92} height={115} sizes="92px" />}
                  <span><strong>{p.name}</strong><br />{p.colour}<br />{naira(p.price)}</span>
                </Link></li>
              ))}</ul>
            )}
          </li>
        ))}
        {busy && <li data-who="navon"><p>Navon is thinking…</p></li>}
      </ol>
      <form className="form" onSubmit={submit}>
        {error && (
          <div className="message stack">
            <p role="alert">{error}</p>
            <a className="button small" href={waLink(whatsapp, `Hello MITE ORIGINALS, I have a question: ${text.trim()}`)}>Send it on WhatsApp</a>
          </div>
        )}
        <div className="field"><label htmlFor="ask">Your question</label>
          <textarea id="ask" rows={2} maxLength={600} required value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia('(pointer: fine)').matches) { e.preventDefault(); void ask(text); } }} />
        </div>
        {training && (
          <label className="navon-keep"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
            <span>Keep this chat to train Navon. Leave out names, phone numbers and addresses. <Link href="/privacy#navon">How this works</Link></span></label>
        )}
        <button className="button" disabled={busy || !text.trim()}>Ask</button>
      </form>
      <div ref={end} />
    </>
  );
}
