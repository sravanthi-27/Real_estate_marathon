import { NextResponse } from 'next/server';

export function GET() {
  return new NextResponse(
    'User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/admin/\n',
    { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } },
  );
}
