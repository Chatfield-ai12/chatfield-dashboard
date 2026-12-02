import crypto from 'crypto'

// Server-only secret. AUTH_SECRET if set, otherwise the service key (never sent to the browser).
const SECRET = process.env.AUTH_SECRET || process.env.SUPABASE_SERVICE_KEY || ''

export function signToken(payload, ttlDays = 7) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + ttlDays * 86400000 })).toString('base64url')
  const sig = crypto.createHmac('sha256', SECRET).update(body).digest('base64url')
  return body + '.' + sig
}

export function verifyToken(token) {
  if (!SECRET || !token || token.indexOf('.') === -1) return null
  const [body, sig] = token.split('.')
  const expected = crypto.createHmac('sha256', SECRET).update(body).digest('base64url')
  const a = Buffer.from(sig || '')
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString())
    if (!p.exp || p.exp < Date.now()) return null
    return p
  } catch {
    return null
  }
}

export function authFromRequest(req) {
  const h = req.headers.get('authorization') || ''
  return verifyToken(h.replace(/^Bearer\s+/i, ''))
}

export const unauthorized = () => Response.json({ error: 'Nicht angemeldet' }, { status: 401 })
export const forbidden = () => Response.json({ error: 'Keine Berechtigung' }, { status: 403 })
