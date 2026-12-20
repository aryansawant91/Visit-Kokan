import { NextRequest, NextResponse } from 'next/server'

const PUBLIC_PATHS = [
  '/',
  '/saved',
  '/my-trips', '/services', '/travel.webmanifest', '/travel-sw.js', '/offline.html', '/offline.js',
  '/login',
  '/register',
  '/forgot-password',
  '/about',
  '/contact',
  '/destinations',
  '/listings',
  '/products',
  '/blogs',
  '/robots.txt',
  '/sitemap.xml',
  '/treks',
  '/search',
  '/cart',
  '/privacy',
  '/terms',
  '/checkout',
  '/order-confirmation',
  '/trip-planner',
  '/ferry',
  '/map',
  '/vendor/register',
]

const ADMIN_PREFIX = '/admin'
const VENDOR_PREFIX = '/vendor'
const USER_PROTECTED = ['/dashboard', '/bookings', '/wishlist', '/profile', '/orders']

function isPublic(pathname: string): boolean {
  if (pathname.startsWith('/api/admin/')) return false
  if (pathname.startsWith('/api/expenses')) return false
  if (pathname.startsWith('/api/vendors')) return false
  if (pathname.startsWith('/api/')) return true
  if (pathname.startsWith('/_next/')) return true
  if (pathname.startsWith('/icons/') || pathname.startsWith('/images/')) return true
  if (pathname.startsWith('/.well-known/')) return true
  if (pathname === '/favicon.ico') return true
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'))
}

interface SessionPayload {
  uid: string
  role: 'admin' | 'vendor' | 'user'
  vendorStatus?: 'pending' | 'approved' | 'rejected'
}

function getSession(req: NextRequest): SessionPayload | null {
  const raw = req.cookies.get('vk_session')?.value
  if (!raw) return null

  try {
    if (raw.includes('.')) {
      const [b64] = raw.split('.')
      if (b64) {
        const json = atob(b64.replace(/-/g, '+').replace(/_/g, '/'))
        return JSON.parse(json) as SessionPayload
      }
    }

    return JSON.parse(raw) as SessionPayload
  } catch {
    try {
      return JSON.parse(decodeURIComponent(raw)) as SessionPayload
    } catch {
      return null
    }
  }
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  if (isPublic(pathname)) return NextResponse.next()

  const session = getSession(req)
  const loginUrl = new URL('/login', req.url)
  loginUrl.searchParams.set('redirect', pathname)

  if (pathname.startsWith('/api/admin/') || pathname.startsWith('/api/expenses') || pathname.startsWith('/api/vendors')) {
    if (session?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 403 })
    }
    return NextResponse.next()
  }

  if (!session) return NextResponse.redirect(loginUrl)

  const { role, vendorStatus } = session

  if (pathname.startsWith(ADMIN_PREFIX)) {
    if (role !== 'admin') {
      return NextResponse.redirect(new URL(role === 'vendor' ? '/vendor/dashboard' : '/dashboard', req.url))
    }
    return NextResponse.next()
  }

  if (pathname.startsWith(VENDOR_PREFIX)) {
    if (role === 'admin') return NextResponse.next()
    if (role !== 'vendor') return NextResponse.redirect(new URL('/dashboard', req.url))
    if (pathname === '/vendor/pending' || pathname === '/vendor/register') return NextResponse.next()
    if (vendorStatus !== 'approved') return NextResponse.redirect(new URL('/vendor/pending', req.url))
    return NextResponse.next()
  }

  if (USER_PROTECTED.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    if (role === 'admin') return NextResponse.redirect(new URL('/admin/dashboard', req.url))
    if (role === 'vendor' && vendorStatus === 'approved') {
      return NextResponse.redirect(new URL('/vendor/dashboard', req.url))
    }
    return NextResponse.next()
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon\\.ico).*)'],
}
