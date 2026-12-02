import { supabase } from '../../../lib/supabase'
import { authFromRequest, unauthorized, forbidden } from '../../../lib/auth'

const FELDER = 'id, name, email, branche, login_email, erstellt_am'

export async function GET(req) {
  const auth = authFromRequest(req)
  if (!auth) return unauthorized()

  let query = supabase.from('kunden').select(FELDER).order('erstellt_am', { ascending: false })
  // Kunde bekommt nur sein eigenes Profil
  if (auth.rolle === 'kunde') query = query.eq('id', auth.kunden_id)
  else if (auth.rolle !== 'admin') return forbidden()

  const { data, error } = await query
  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json(data)
}

export async function POST(req) {
  const auth = authFromRequest(req)
  if (!auth) return unauthorized()
  if (auth.rolle !== 'admin') return forbidden()

  const body = await req.json().catch(() => ({}))
  const name = String(body.name || '').trim()
  const login_email = String(body.login_email || '').trim().toLowerCase()
  const login_passwort = String(body.login_passwort || '')
  if (!name || !login_email || !login_passwort) {
    return Response.json({ error: 'Firmenname, Login-E-Mail und Passwort sind Pflicht.' }, { status: 400 })
  }
  if (login_passwort.length < 8) {
    return Response.json({ error: 'Passwort muss mindestens 8 Zeichen haben.' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('kunden')
    .insert([{
      name,
      email: String(body.email || '').trim() || null,
      branche: String(body.branche || '').trim() || null,
      login_email,
      login_passwort
    }])
    .select(FELDER)

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json(data[0])
}
