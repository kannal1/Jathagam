import { NextRequest, NextResponse } from 'next/server';
import { buildHoroscope, horoscopeBody } from '@/lib/server/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const parsed = horoscopeBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid input', details: parsed.error.issues }, { status: 400 });
  }
  try {
    const body = buildHoroscope(parsed.data);
    return new NextResponse(body, { headers: { 'content-type': 'application/json' } });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 422 });
  }
}
