import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { isAdminRequest } from '@/lib/admin-auth'

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Restrict /projects index and /wiki routes so regular visitors cannot navigate to them
  if (pathname === '/projects' || pathname === '/wiki' || pathname.startsWith('/wiki/')) {
    if (isAdminRequest(req)) {
      return NextResponse.next()
    }
    return NextResponse.redirect(new URL('/', req.url))
  }

  if (!pathname.startsWith('/admin') && !pathname.startsWith('/outstatic')) {
    return NextResponse.next()
  }

  const basicAuth = req.headers.get('authorization')

  if (basicAuth) {
    const authValue = basicAuth.split(' ')[1]
    const [user, pwd] = atob(authValue).split(':')

    const validUser = process.env.ADMIN_USER || 'admin'
    const validPass = process.env.ADMIN_PASSWORD || 'vibecoder'

    if (user === validUser && pwd === validPass) {
      return NextResponse.next()
    }
  }

  return new NextResponse('Auth required', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Secure Area"',
    },
  })
}

export const config = {
  matcher: ['/admin/:path*', '/outstatic/:path*', '/projects', '/wiki', '/wiki/:path*'],
}
