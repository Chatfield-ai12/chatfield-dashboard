import { supabase } from '../../../lib/supabase'
import { signToken } from '../../../lib/auth'

// Admin credentials aus env
const ADMINS = [
  { email: process.env.ADMIN_EMAIL, passwort: process.env.ADMIN_PASSWORT, name: 'Lev Hasler' },
  { email: process.env.ADMIN_EMAIL_2, passwort: process.env.ADMIN_PASSWORT_2, name: 'Lino Olimpio' },
]

const FEHLER = { ok: false, fehler: 'E-Mail oder Passwort falsch' }

export async function POST(req) {
  const body = await req.json().catch(() => ({}))
  const email = String(body.email || '').trim().toLowerCase()
  const passwort = String(body.passwort || '')
  if (!email || !passwort) return Response.json(FEHLER)

  // Admin Login
  const admin = ADMINS.find(a => a.email && a.email.toLowerCase() === email && a.passwort && a.passwort === passwort)
  if (admin) {
    return Response.json({
      ok: true,
      token: signToken({ rolle: 'admin', name: admin.name }),
      rolle: 'admin',
      name: admin.name
    })
  }

  // Kunden Login
  const { data: kunde, error } = await supabase
    .from('kunden')
    .select('id, name, login_email, login_passwort')
    .eq('login_email', email)
    .maybeSingle()

  if (error || !kunde || kunde.login_passwort !== passwort) return Response.json(FEHLER)

  return Response.json({
    ok: true,
    token: signToken({ rolle: 'kunde', kunden_id: kunde.id, name: kunde.name }),
    rolle: 'kunde',
    name: kunde.name,
    kunden_id: kunde.id
  })
}
