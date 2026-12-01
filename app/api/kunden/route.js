import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
)

export async function GET() {
  const { data, error } = await supabase
    .from('kunden')
    .select('id, name, email, branche, erstellt_am')
    .order('erstellt_am', { ascending: false })

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json(data)
}

export async function POST(req) {
  const body = await req.json()
  const { name, email, branche, login_email, login_passwort } = body

  const { data, error } = await supabase
    .from('kunden')
    .insert([{ name, email, branche, login_email, login_passwort }])
    .select()

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json(data[0])
}
