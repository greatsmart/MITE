import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { betaJSONSchemaOutputFormat } from '@anthropic-ai/sdk/helpers/beta/json-schema';
import { RULES, shopFacts, type Turn } from './navon-prompt';
import { getProducts, getSettings, getVariants, getZones } from './shop';

export const navonOn = () => Boolean(process.env.ANTHROPIC_API_KEY);

export type NavonPiece = { slug: string; name: string; price: number; colour: string; image: string | null };
export type Answer = { text: string; pieces: NavonPiece[]; model: string };

const format = betaJSONSchemaOutputFormat({
  type: 'object',
  properties: {
    reply: { type: 'string', description: 'What Navon says to the member' },
    pieces: { type: 'array', items: { type: 'string' }, description: 'Slugs from the shop facts, at most three' },
  },
  required: ['reply', 'pieces'],
  additionalProperties: false,
} as const);

let client: Anthropic | undefined;

/** Answers from the shop as this member sees it, so Navon can't mention a hidden piece. Throws when there is no answer. */
export async function askShop(turns: Turn[]): Promise<Answer> {
  const [products, zones, settings] = await Promise.all([getProducts(), getZones(), getSettings()]);
  const variants = products.length ? await getVariants(products.map((p) => p.id)) : [];
  client ??= new Anthropic({ maxRetries: 1, timeout: 25_000 });
  const response = await client.beta.messages.parse({
    model: process.env.AI_MODEL || 'claude-opus-5-6',
    max_tokens: 4000,
    // If the model declines a harmless question by mistake, another model answers it.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    cache_control: { type: 'ephemeral' },
    system: `${RULES}\n\n${shopFacts({ products, variants, zones, settings })}`,
    messages: turns.map((t) => ({ role: t.who === 'you' ? 'user' as const : 'assistant' as const, content: t.text })),
    output_config: { effort: 'low', format },
  });
  const text = response.parsed_output?.reply?.trim();
  if (response.stop_reason !== 'end_turn' || !text) throw new Error(`no answer: ${response.stop_reason}`);
  const wanted = [...new Set(response.parsed_output!.pieces)];
  const pieces = wanted.flatMap((slug) => products.find((p) => p.slug === slug) ?? []).slice(0, 3)
    .map((p) => ({ slug: p.slug, name: p.name, price: p.price, colour: p.colour, image: p.images[0] ?? null }));
  return { text, pieces, model: response.model };
}
