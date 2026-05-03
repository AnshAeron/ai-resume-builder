import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const protectedRoutes = ['/dashboard', '/resume', '/coach', '/profile'];
const authRoutes = ['/auth/signin', '/auth/signup', '/auth/forgot-password'];
const isDemoAuthMode = process.env.AUTH_DEMO_MODE === 'true';

export function middleware(request: NextRequest) {
  if (isDemoAuthMode) {
    return NextResponse.next();
  }

  const token = request.cookies.get('auth-token')?.value;
  const { pathname, search } = request.nextUrl;

  const isProtected = protectedRoutes.some((route) => pathname.startsWith(route));
  const isAuthRoute = authRoutes.some((route) => pathname.startsWith(route));

  if (isProtected && !token) {
    const signInUrl = new URL('/auth/signin', request.url);
    signInUrl.searchParams.set('redirect', `${pathname}${search}`);
    return NextResponse.redirect(signInUrl);
  }

  if (isAuthRoute && token) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/resume/:path*', '/coach/:path*', '/profile/:path*', '/auth/:path*'],
};