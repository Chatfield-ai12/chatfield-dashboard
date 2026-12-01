import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
)

export async function GET(req) {
  const { searchParams } = new URL(req.url)
  const kunden_id = searchParams.get('kunden_id')
  const rolle = searchParams.get('rolle')

  let query = supabase
    .from('leads')
    .select('*, kunden(name, branche)')
    .order('erstellt_am', { ascending: false })

  // Kunde sieht nur seine Leads
  if (rolle === 'kunde' && kunden_id) {
    query = query.eq('kunden_id', kunden_id)
  }

  const { data, error } = await query

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json(data)
}

export async function POST(req) {
  const body = await req.json()
  const { kunden_id, besucher_name, telefon, anliegen, gespraech } = body

  const { data, error } = await supabase
    .from('leads')
    .insert([{ kunden_id, besucher_name, telefon, anliegen, gespraech }])
    .select()

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json(data[0])
}
