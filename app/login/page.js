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
      router.push('/dashboard')
    } else {
      setFehler(data.fehler || 'Login fehlgeschlagen')
      setLaden(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1rem'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '400px',
        background: '#1a1d27',
        borderRadius: '16px',
        padding: '2.5rem',
        border: '1px solid #2a2d3a'
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            fontSize: '1.5rem',
            fontWeight: '800',
            color: '#fff',
            letterSpacing: '-0.03em'
          }}>
            Chatfield <span style={{ color: '#3d8ef8' }}>AI</span>
          </div>
          <div style={{ color: '#6b7280', fontSize: '14px', marginTop: '4px' }}>
            Dashboard Login
          </div>
        </div>

        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '13px', color: '#9ca3af', marginBottom: '6px' }}>
              E-Mail
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="ihre@email.ch"
              style={{
                width: '100%',
                padding: '10px 14px',
                background: '#0f1117',
                border: '1px solid #2a2d3a',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '14px',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', fontSize: '13px', color: '#9ca3af', marginBottom: '6px' }}>
              Passwort
            </label>
            <input
              type="password"
              value={passwort}
              onChange={e => setPasswort(e.target.value)}
              required
              placeholder="••••••••"
              style={{
                width: '100%',
                padding: '10px 14px',
                background: '#0f1117',
                border: '1px solid #2a2d3a',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '14px',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {fehler && (
            <div style={{
              background: '#2d1b1b',
              border: '1px solid #ef4444',
              borderRadius: '8px',
              padding: '10px 14px',
              fontSize: '13px',
              color: '#ef4444',
              marginBottom: '1rem'
            }}>
              {fehler}
            </div>
          )}

          <button
            type="submit"
            disabled={laden}
            style={{
              width: '100%',
              padding: '12px',
              background: '#3d8ef8',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: laden ? 'not-allowed' : 'pointer',
              opacity: laden ? 0.7 : 1
            }}
          >
            {laden ? 'Wird eingeloggt...' : 'Einloggen'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '12px', color: '#4b5563' }}>
          Probleme beim Login? Kontakt: lev@chatfield-ai.ch
        </div>
      </div>
    </div>
  )
}
