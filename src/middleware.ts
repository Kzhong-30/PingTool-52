import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from './lib/constants';

const publicRoutes = [
  '/',
  '/login',
  '/register',
  '/courses',
  '/forum',
  '/sheet-music',
  '/metronome',
  '/uploads',
  '/_next',
  '/api/auth/login',
  '/api/auth/register',
  '/api/upload',
  '/api/courses',
  '/api/forum',
  '/api/sheet-music',
];

const teacherRoutes = ['/teacher/', '/api/teacher/'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isPublicRoute = publicRoutes.some(
    (route) => pathname === route || pathname.startsWith(route + '/') || pathname.startsWith(route)
  );

  if (isPublicRoute) {
    return NextResponse.next();
  }

  let token = request.cookies.get('token')?.value;

  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7);
  }

  if (!token) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { role: string };

    const isTeacherRoute = teacherRoutes.some((route) => pathname.startsWith(route));

    if (isTeacherRoute && decoded.role !== 'TEACHER') {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      return NextResponse.redirect(new URL('/', request.url));
    }

    return NextResponse.next();
  } catch (error) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
