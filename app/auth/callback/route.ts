import { NextResponse, type NextRequest } from 'next/server';
import { safeNext } from '@/lib/format';
import { db } from '@/lib/supabase-server';

// Google sends people back here with a one-time code.
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeNext(url.searchParams.get('next'));
  const code = url.searchParams.get('code');
  const failed = code ? (await (await db()).auth.exchangeCodeForSession(code)).error : true;
  return NextResponse.redirect(new URL(failed ? `/sign-in?problem=google&next=${encodeURIComponent(next)}` : next, url.origin));
}
