import { supabase } from '../../../lib/supabase'
import { authFromRequest, unauthorized } from '../../../lib/auth'

export async function GET(req) {
  const auth = authFromRequest(req)
  if (!auth) return unauthorized()

  const { searchParams } = new URL(req.url)

  let query = supabase
    .from('leads')
    .select('*')
    .order('erstellt_am', { ascending: false })

  if (auth.rolle === 'kunde') {
    // Kunde sieht immer nur seine eigenen Leads, egal was in der URL steht
    query = query.eq('kunden_id', auth.kunden_id)
  } else if (auth.rolle === 'admin' && searchParams.get('kunden_id')) {
    query = query.eq('kunden_id', searchParams.get('kunden_id'))
  }

  const { data, error } = await query
  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json(data)
}

// Bleibt offen: der Website-Bot (chatfield-ai.ch/api/chat) speichert hier Leads.
// Nur Einfügen, kein Lesen.
export async function POST(req) {
  const body = await req.json().catch(() => ({}))
  const { kunden_id, besucher_name, telefon, anliegen, gespraech } = body

  // Nur echte Leads: Telefonnummer (mind. 6 Ziffern) oder E-Mail
  const kontakt = String(telefon || '')
  if (!(kontakt.includes('@') || (kontakt.match(/\d/g) || []).length >= 6)) {
    return Response.json({ ok: false, skipped: 'kein Kontakt' })
  }

  const { data, error } = await supabase
    .from('leads')
    .insert([{ kunden_id: kunden_id || null, besucher_name, telefon, anliegen, gespraech }])
    .select('id')

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ ok: true, id: data[0]?.id })
}
