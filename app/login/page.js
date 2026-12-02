'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [passwort, setPasswort] = useState('')
  const [fehler, setFehler] = useState('')
  const [laden, setLaden] = useState(false)
  const router = useRouter()

  async function handleLogin(e) {
    e.preventDefault()
    setLaden(true)
    setFehler('')
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, passwort })
      })
      const data = await res.json()
      if (data.ok) {
        localStorage.setItem('cf_token', data.token)
        localStorage.setItem('cf_rolle', data.rolle)
        localStorage.setItem('cf_name', data.name)
        if (data.kunden_id) localStorage.setItem('cf_kunden_id', data.kunden_id)
        else localStorage.removeItem('cf_kunden_id')
        router.push('/dashboard')
        return
      }
      setFehler(data.fehler || 'Anmeldung fehlgeschlagen.')
    } catch {
      setFehler('Keine Verbindung. Bitte nochmal versuchen.')
    }
    setLaden(false)
  }

  return (
    <div className="login-wrap">
      <div className="login">
        <div className="brand">Chatfield <span>AI</span></div>
        <p className="login-sub">Melden Sie sich an, um Ihre Leads und Statistiken zu sehen.</p>
        <form className="panel panel-pad" onSubmit={handleLogin}>
          {fehler && <div className="msg err">{fehler}</div>}
          <div className="field">
            <label htmlFor="email">E-Mail</label>
            <input id="email" className="input" type="email" autoComplete="username" value={email}
              onChange={e => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="pw">Passwort</label>
            <input id="pw" className="input" type="password" autoComplete="current-password" value={passwort}
              onChange={e => setPasswort(e.target.value)} required />
          </div>
          <button className="btn btn-primary" style={{ width: '100%', padding: '10px' }} disabled={laden}>
            {laden ? 'Wird angemeldet …' : 'Anmelden'}
          </button>
        </form>
        <p className="dim" style={{ marginTop: 16, textAlign: 'center' }}>
          Passwort vergessen? <a href="mailto:lev@chatfield-ai.ch">lev@chatfield-ai.ch</a>
        </p>
      </div>
    </div>
  )
}
