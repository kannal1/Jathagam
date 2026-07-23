import { NextRequest, NextResponse } from 'next/server';
import { buildPorutham, poruthamBody } from '@/lib/server/service';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const parsed = poruthamBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid input', details: parsed.error.issues }, { status: 400 });
  }
  return NextResponse.json(buildPorutham(parsed.data));
}
