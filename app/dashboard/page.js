'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function Dashboard() {
  const [leads, setLeads] = useState([])
  const [kunden, setKunden] = useState([])
  const [aktiveTab, setAktiveTab] = useState('leads')
  const [rolle, setRolle] = useState('')
  const [name, setName] = useState('')
  const [laden, setLaden] = useState(true)
  const [neuerKunde, setNeuerKunde] = useState({ name: '', email: '', branche: '', login_email: '', login_passwort: '' })
  const [kundeGespeichert, setKundeGespeichert] = useState(false)
  const [kundeFehler, setKundeFehler] = useState('')
  const [speichert, setSpeichert] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const token = localStorage.getItem('cf_token')
    if (!token) { router.push('/login'); return }

    const r = localStorage.getItem('cf_rolle')
    const n = localStorage.getItem('cf_name')
    const kunden_id = localStorage.getItem('cf_kunden_id')
    setRolle(r)
    setName(n)

    // Leads laden
    const leadsUrl = r === 'admin'
      ? '/api/leads?rolle=admin'
      : `/api/leads?rolle=kunde&kunden_id=${kunden_id}`

    fetch(leadsUrl)
      .then(r => r.json())
      .then(data => { setLeads(Array.isArray(data) ? data : []); setLaden(false) })
      .catch(e => { console.error('leads fetch error:', e); setLaden(false) })

    // Admin: alle Kunden laden
    if (r === 'admin') {
      fetch('/api/kunden')
        .then(r => r.json())
        .then(data => setKunden(Array.isArray(data) ? data : []))
    }
  }, [])

  function logout() {
    localStorage.clear()
    router.push('/login')
  }

  async function kundeErstellen(e) {
    e.preventDefault()
    setKundeFehler('')
    setSpeichert(true)
    try {
      const res = await fetch('/api/kunden', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(neuerKunde)
      })
      const data = await res.json()
      if (data && data.id) {
        setKunden([data, ...kunden])
        setNeuerKunde({ name: '', email: '', branche: '', login_email: '', login_passwort: '' })
        setKundeGespeichert(true)
        setTimeout(() => setKundeGespeichert(false), 3000)
      } else {
        setKundeFehler(data && data.error ? data.error : 'Speichern fehlgeschlagen – unbekannter Fehler.')
      }
    } catch (err) {
      setKundeFehler('Netzwerkfehler: ' + err.message)
    } finally {
      setSpeichert(false)
    }
  }

  const styles = {
    nav: {
      background: '#1a1d27',
      borderBottom: '1px solid #2a2d3a',
      padding: '0 2rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: '60px'
    },
    logo: { fontSize: '1.1rem', fontWeight: '800', color: '#fff' },
    logoutBtn: {
      background: 'transparent',
      border: '1px solid #2a2d3a',
      color: '#9ca3af',
      padding: '6px 14px',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: '13px'
    },
    main: { maxWidth: '1100px', margin: '0 auto', padding: '2rem' },
    tabs: { display: 'flex', gap: '8px', marginBottom: '2rem' },
    tab: (aktiv) => ({
      padding: '8px 20px',
      borderRadius: '8px',
      border: 'none',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: '500',
      background: aktiv ? '#3d8ef8' : '#1a1d27',
      color: aktiv ? '#fff' : '#9ca3af',
      border: aktiv ? 'none' : '1px solid #2a2d3a'
    }),
    card: {
      background: '#1a1d27',
      border: '1px solid #2a2d3a',
      borderRadius: '12px',
      overflow: 'hidden'
    },
    th: {
      padding: '12px 16px',
      textAlign: 'left',
      fontSize: '12px',
      fontWeight: '600',
      color: '#6b7280',
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
      borderBottom: '1px solid #2a2d3a',
      background: '#13151e'
    },
    td: {
      padding: '14px 16px',
      fontSize: '14px',
      color: '#e5e7eb',
      borderBottom: '1px solid #1f2232'
    },
    statCard: {
      background: '#1a1d27',
      border: '1px solid #2a2d3a',
      borderRadius: '12px',
      padding: '1.5rem'
    },
    input: {
      width: '100%',
      padding: '10px 14px',
      background: '#0f1117',
      border: '1px solid #2a2d3a',
      borderRadius: '8px',
      color: '#fff',
      fontSize: '14px',
      outline: 'none',
      boxSizing: 'border-box'
    }
  }

  const heute = leads.filter(l => {
    const d = new Date(l.erstellt_am)
    const jetzt = new Date()
    return d.toDateString() === jetzt.toDateString()
  }).length

  const dieseWoche = leads.filter(l => {
    const d = new Date(l.erstellt_am)
    const jetzt = new Date()
    const wochenStart = new Date(jetzt.setDate(jetzt.getDate() - jetzt.getDay()))
    return d >= wochenStart
  }).length

  return (
    <div>
      {/* Nav */}
      <nav style={styles.nav}>
        <div style={styles.logo}>
          Chatfield <span style={{ color: '#3d8ef8' }}>AI</span>
          {rolle === 'admin' && <span style={{ fontSize: '11px', background: '#3d8ef8', borderRadius: '4px', padding: '2px 6px', marginLeft: '8px' }}>ADMIN</span>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '14px', color: '#9ca3af' }}>{name}</span>
          <button onClick={logout} style={styles.logoutBtn}>Logout</button>
        </div>
      </nav>

      <main style={styles.main}>
        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
          <div style={styles.statCard}>
            <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Total Leads</div>
            <div style={{ fontSize: '2rem', fontWeight: '800', color: '#3d8ef8' }}>{leads.length}</div>
          </div>
          <div style={styles.statCard}>
            <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Heute</div>
            <div style={{ fontSize: '2rem', fontWeight: '800', color: '#10b981' }}>{heute}</div>
          </div>
          <div style={styles.statCard}>
            <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Diese Woche</div>
            <div style={{ fontSize: '2rem', fontWeight: '800', color: '#f59e0b' }}>{dieseWoche}</div>
          </div>
        </div>

        {/* Tabs */}
        <div style={styles.tabs}>
          <button style={styles.tab(aktiveTab === 'leads')} onClick={() => setAktiveTab('leads')}>
            Leads
          </button>
          {rolle === 'admin' && (
            <>
              <button style={styles.tab(aktiveTab === 'kunden')} onClick={() => setAktiveTab('kunden')}>
                Kunden ({kunden.length})
              </button>
              <button style={styles.tab(aktiveTab === 'neuer-kunde')} onClick={() => setAktiveTab('neuer-kunde')}>
                + Neuer Kunde
              </button>
            </>
          )}
        </div>

        {/* Leads Tab */}
        {aktiveTab === 'leads' && (
          <div style={styles.card}>
            {laden ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: '#6b7280' }}>Leads werden geladen...</div>
            ) : leads.length === 0 ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: '#6b7280' }}>
                Noch keine Leads vorhanden.
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    {rolle === 'admin' && <th style={styles.th}>Kunde</th>}
                    <th style={styles.th}>Name</th>
                    <th style={styles.th}>Telefon</th>
                    <th style={styles.th}>Anliegen</th>
                    <th style={styles.th}>Datum</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map(lead => (
                    <tr key={lead.id} style={{ cursor: 'pointer' }}>
                      {rolle === 'admin' && (
                        <td style={styles.td}>
                          <span style={{ fontSize: '12px', background: '#1f2937', padding: '2px 8px', borderRadius: '4px', color: '#9ca3af' }}>
                            {(kunden.find(k => k.id === lead.kunden_id)?.name) || '—'}
                          </span>
                        </td>
                      )}
                      <td style={styles.td}><strong>{lead.besucher_name || '—'}</strong></td>
                      <td style={styles.td}>
                        {lead.telefon
                          ? <a href={`tel:${lead.telefon}`} style={{ color: '#3d8ef8', textDecoration: 'none' }}>{lead.telefon}</a>
                          : '—'}
                      </td>
                      <td style={{ ...styles.td, maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {lead.anliegen || '—'}
                      </td>
                      <td style={{ ...styles.td, color: '#6b7280', fontSize: '12px' }}>
                        {new Date(lead.erstellt_am).toLocaleString('de-CH')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Kunden Tab (Admin only) */}
        {aktiveTab === 'kunden' && rolle === 'admin' && (
          <div style={styles.card}>
            {kunden.length === 0 ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: '#6b7280' }}>
                Noch keine Kunden. Erstelle den ersten Kunden.
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={styles.th}>Name</th>
                    <th style={styles.th}>Branche</th>
                    <th style={styles.th}>Login Email</th>
                    <th style={styles.th}>Erstellt</th>
                  </tr>
                </thead>
                <tbody>
                  {kunden.map(k => (
                    <tr key={k.id}>
                      <td style={styles.td}><strong>{k.name}</strong></td>
                      <td style={{ ...styles.td, color: '#9ca3af' }}>{k.branche || '—'}</td>
                      <td style={{ ...styles.td, color: '#6b7280', fontSize: '12px' }}>{k.email || '—'}</td>
                      <td style={{ ...styles.td, color: '#6b7280', fontSize: '12px' }}>
                        {new Date(k.erstellt_am).toLocaleDateString('de-CH')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Neuer Kunde Tab (Admin only) */}
        {aktiveTab === 'neuer-kunde' && rolle === 'admin' && (
          <div style={{ ...styles.card, padding: '2rem', maxWidth: '500px' }}>
            <h3 style={{ margin: '0 0 1.5rem', fontSize: '1rem', fontWeight: '700' }}>Neuen Kunden erstellen</h3>
            <form onSubmit={kundeErstellen}>
              {[
                { label: 'Firmenname', key: 'name', placeholder: 'Zahnarztpraxis Müller', required: true },
                { label: 'E-Mail (intern)', key: 'email', placeholder: 'info@praxis-mueller.ch' },
                { label: 'Branche', key: 'branche', placeholder: 'Zahnarzt' },
                { label: 'Login E-Mail (für Kunde)', key: 'login_email', placeholder: 'login@praxis-mueller.ch', required: true },
                { label: 'Login Passwort', key: 'login_passwort', placeholder: 'Sicheres Passwort', required: true },
              ].map(f => (
                <div key={f.key} style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '13px', color: '#9ca3af', marginBottom: '6px' }}>
                    {f.label} {f.required && <span style={{ color: '#ef4444' }}>*</span>}
                  </label>
                  <input
                    type="text"
                    value={neuerKunde[f.key]}
                    onChange={e => setNeuerKunde({ ...neuerKunde, [f.key]: e.target.value })}
                    placeholder={f.placeholder}
                    required={f.required}
                    style={styles.input}
                  />
                </div>
              ))}
              {kundeGespeichert && (
                <div style={{ background: '#064e3b', border: '1px solid #10b981', borderRadius: '8px', padding: '10px', marginBottom: '1rem', fontSize: '13px', color: '#10b981' }}>
                  Kunde erfolgreich erstellt!
                </div>
              )}
              {kundeFehler && (
                <div style={{ background: '#4e0608', border: '1px solid #ef4444', borderRadius: '8px', padding: '10px', marginBottom: '1rem', fontSize: '13px', color: '#f87171' }}>
                  {kundeFehler}
                </div>
              )}
              <button type="submit" disabled={speichert} style={{
                width: '100%',
                padding: '12px',
                background: speichert ? '#2a5aa0' : '#3d8ef8',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: '600',
                cursor: speichert ? 'not-allowed' : 'pointer'
              }}>
                {speichert ? 'Wird erstellt …' : 'Kunde erstellen'}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  )
}
