import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Simple rate limiting store (in production, use Redis)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>()

function rateLimit(identifier: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  const key = identifier
  const record = rateLimitStore.get(key)

  if (!record || now > record.resetTime) {
    rateLimitStore.set(key, {
      count: 1,
      resetTime: now + windowMs,
    })
    return true
  }

  if (record.count >= limit) {
    return false
  }

  record.count++
  return true
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Rate limiting for webhooks
  if (pathname.startsWith('/api/webhooks/')) {
    const ip = request.ip || 'unknown'
    const identifier = `webhook:${ip}`
    
    if (!rateLimit(identifier, 100, 60 * 1000)) { // 100 requests per minute
      return new NextResponse('Too Many Requests', { status: 429 })
    }
  }

  // Rate limiting for campaigns
  if (pathname.startsWith('/api/campaigns/') && request.method === 'POST') {
    const ip = request.ip || 'unknown'
    const identifier = `campaign:${ip}`
    
    if (!rateLimit(identifier, 10, 60 * 1000)) { // 10 campaigns per minute
      return new NextResponse('Too Many Requests', { status: 429 })
    }
  }

  // Rate limiting for AI endpoints
  if (pathname.startsWith('/api/ai/')) {
    const ip = request.ip || 'unknown'
    const identifier = `ai:${ip}`
    
    if (!rateLimit(identifier, 50, 60 * 1000)) { // 50 requests per minute
      return new NextResponse('Too Many Requests', { status: 429 })
    }
  }

  // Add security headers
  const response = NextResponse.next()
  
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Referrer-Policy', 'origin-when-cross-origin')
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  
  // CSP for production
  if (process.env.NODE_ENV === 'production') {
    response.headers.set(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:;"
    )
  }

  return response
}

export const config = {
  matcher: [
    '/api/:path*',
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}
