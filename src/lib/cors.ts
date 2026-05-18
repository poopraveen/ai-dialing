import { NextRequest, NextResponse } from 'next/server'

const DEFAULT_HEADERS = {
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-API-Key',
  'Access-Control-Max-Age': '86400',
}

function parseAllowedOrigins(): Set<string> {
  const raw = process.env.ALLOWED_CONNECT_ORIGINS || ''
  const origins = raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)
  return new Set(origins)
}

export function corsHeaders(req: NextRequest): Record<string, string> {
  const origin = req.headers.get('origin')
  const allowed = parseAllowedOrigins()

  if (!origin || !allowed.has(origin)) {
    return { ...DEFAULT_HEADERS }
  }

  return {
    ...DEFAULT_HEADERS,
    'Access-Control-Allow-Origin': origin,
    Vary: 'Origin',
  }
}

export function jsonWithCors(
  req: NextRequest,
  body: unknown,
  status = 200
): NextResponse {
  return NextResponse.json(body, { status, headers: corsHeaders(req) })
}

export function optionsResponse(req: NextRequest): NextResponse {
  return new NextResponse(null, { status: 204, headers: corsHeaders(req) })
}

export function isOriginAllowed(req: NextRequest): boolean {
  const origin = req.headers.get('origin')
  if (!origin) return true
  return parseAllowedOrigins().has(origin)
}
