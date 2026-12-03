import { NextResponse } from 'next/server';
import { getPublicEventState } from '@/server/services/eventSettings';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 30;

export async function GET() {
  try {
    const data = await getPublicEventState();
    return NextResponse.json({ ok: true, data }, {
      headers: { 'cache-control': 'no-store' },
    });
  } catch (error) {
    return NextResponse.json({ ok: false, error: 'Could not load event status.' }, { status: 500 });
  }
}
