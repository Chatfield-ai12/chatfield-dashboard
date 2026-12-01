import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
)

// Admin credentials aus env
const ADMINS = [
  { email: process.env.ADMIN_EMAIL, passwort: process.env.ADMIN_PASSWORT, name: 'Chatfield Admin' },
  { email: process.env.ADMIN_EMAIL_2, passwort: process.env.ADMIN_PASSWORT_2, name: 'Chatfield Admin' },
]

export async function POST(req) {
  const { email, passwort } = await req.json()

  // Admin Login
  const admin = ADMINS.find(a => a.email && a.email === email && a.passwort && a.passwort === passwort)
  if (admin) {
    return Response.json({
      ok: true,
      token: 'admin-' + Date.now(),
      rolle: 'admin',
      name: admin.name
    })
  }

  // Kunden Login
  const { data: kunde, error } = await supabase
    .from('kunden')
    .select('id, name, login_email, login_passwort')
    .eq('login_email', email)
    .single()

  if (error || !kunde) {
    return Response.json({ ok: false, fehler: 'E-Mail nicht gefunden' })
  }

  if (kunde.login_passwort !== passwort) {
    return Response.json({ ok: false, fehler: 'Falsches Passwort' })
  }

  return Response.json({
    ok: true,
    token: 'kunde-' + kunde.id + '-' + Date.now(),
    rolle: 'kunde',
    name: kunde.name,
    kunden_id: kunde.id
  })
}
