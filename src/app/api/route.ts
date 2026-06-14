import { NextResponse } from 'next/server';
import { APP_FULL_NAME, APP_META_DESCRIPTION } from '@/lib/config/app';

export async function GET() {
  return NextResponse.json({
    name: APP_FULL_NAME,
    description: APP_META_DESCRIPTION,
    status: 'ok',
  });
}
