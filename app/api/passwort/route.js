import { supabase } from '../../../lib/supabase'
import { authFromRequest, unauthorized, forbidden } from '../../../lib/auth'

// Kunde: { alt, neu }            -> ändert eigenes Passwort (altes muss stimmen)
// Admin: { kunden_id, neu }      -> setzt Passwort eines Kunden neu
export async function POST(req) {
  const auth = authFromRequest(req)
  if (!auth) return unauthorized()

  const body = await req.json().catch(() => ({}))
  const neu = String(body.neu || '')
  if (neu.length < 8) {
    return Response.json({ error: 'Das neue Passwort braucht mindestens 8 Zeichen.' }, { status: 400 })
  }

  let kundenId
  if (auth.rolle === 'kunde') {
    kundenId = auth.kunden_id
    const { data: kunde, error } = await supabase
      .from('kunden').select('login_passwort').eq('id', kundenId).maybeSingle()
    if (error || !kunde) return Response.json({ error: 'Konto nicht gefunden.' }, { status: 404 })
    if (kunde.login_passwort !== String(body.alt || '')) {
      return Response.json({ error: 'Das aktuelle Passwort stimmt nicht.' }, { status: 400 })
    }
  } else if (auth.rolle === 'admin') {
    kundenId = body.kunden_id
    if (!kundenId) return Response.json({ error: 'kunden_id fehlt.' }, { status: 400 })
  } else {
    return forbidden()
  }

  const { error } = await supabase.from('kunden').update({ login_passwort: neu }).eq('id', kundenId)
  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ ok: true })
}
