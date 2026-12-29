'use server';
import { after } from 'next/server';
import { askShop, navonOn, type NavonPiece } from '@/lib/navon';
import { readTurns } from '@/lib/navon-prompt';
import { saveExchange } from '@/lib/navon-training';
import { db, getMember } from '@/lib/supabase-server';

export type Said = { text: string; pieces: NavonPiece[] } | { error: string };

const LIMITS: Record<string, string> = {
  MINE: 'You’ve asked Navon 20 questions today, which is the most in a day. Message us on WhatsApp for more.',
  SHOP: 'Navon has answered all it can today. Message us on WhatsApp instead.',
};

export async function askNavon(raw: unknown, keep: boolean): Promise<Said> {
  if (!navonOn()) return { error: 'Navon is away right now. Message us on WhatsApp instead.' };
  const member = await getMember();
  if (!member) return { error: 'Your sign-in ran out. Sign in again to ask Navon.' };
  const turns = readTurns(raw);
  if (!turns) return { error: 'Write a question of up to 600 characters.' };

  // Counted in the database before anything is spent. No count, no answer.
  const { data: allowed, error } = await (await db()).rpc('ask_navon');
  if (error || allowed !== 'OK') {
    if (error) console.error('ask_navon', error.message);
    return { error: LIMITS[allowed] ?? 'Navon is away right now. Message us on WhatsApp instead.' };
  }
  try {
    const { model, ...said } = await askShop(turns);
    if (keep === true) after(() => saveExchange(member.id, turns.at(-1)!.text, said.text, model));
    return said;
  } catch (e) {
    console.error('Navon', (e as Error).name, (e as { status?: number }).status ?? '', (e as Error).message.slice(0, 200));
    return { error: 'Navon can’t answer right now. Send us your question on WhatsApp and we’ll reply there.' };
  }
}
