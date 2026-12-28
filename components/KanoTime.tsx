'use client';
import { useEffect, useState } from 'react';
import { kanoSentence } from '@/lib/sky';

export function KanoTime({ initial }: { initial: string }) {
  const [text, setText] = useState(initial);
  useEffect(() => {
    const id = setInterval(() => setText(kanoSentence(new Date())), 10_000);
    return () => clearInterval(id);
  }, []);
  return <p className="hero-time">{text}</p>;
}
