import { NextResponse } from 'next/server';
import { referenceData } from '@/lib/server/service';

export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json(referenceData());
}
