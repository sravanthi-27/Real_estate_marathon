import { NextResponse } from 'next/server';

function nextAdmin(req, pathname) {
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-admin-pathname', pathname);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('x-admin-path', '1');
  return response;
}

export function middleware(req) {
  const { pathname } = req.nextUrl;
  const isAdminPage = pathname.startsWith('/admin');
  const isAdminApi = pathname.startsWith('/api/admin');
  if (!isAdminPage && !isAdminApi) return NextResponse.next();

  if (pathname === '/admin/login' || pathname === '/api/admin/auth/login' || pathname === '/api/admin/login') {
    return nextAdmin(req, pathname);
  }
  const token = req.cookies.get('rem-admin-session')?.value;
  if (!token) {
    if (isAdminApi) return NextResponse.json({ ok: false, error: 'Please sign in to continue.' }, { status: 401 });
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = '/admin/login';
    loginUrl.search = '';
    return NextResponse.redirect(loginUrl);
  }
  return nextAdmin(req, pathname);
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
