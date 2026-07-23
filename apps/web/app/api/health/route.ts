import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json({ ok: true, runtime: 'next-route-handler', time: new Date().toISOString() });
}
