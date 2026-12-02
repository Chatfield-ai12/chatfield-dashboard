'use client'
import { useState, useEffect, useMemo, useCallback } from 'react'
import { useRouter } from 'next/navigation'

/* ---------------- Helpers ---------------- */

function dayStart(offsetDays = 0) {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - offsetDays)
  return d
}

function berechneStats(leads) {
  const heute = dayStart(0).getTime()
  const d7 = dayStart(6).getTime()
  const d30 = dayStart(29).getTime()
  const s = { total: leads.length, heute: 0, d7: 0, d30: 0, mitTelefon: 0 }
  for (const l of leads) {
    const t = new Date(l.erstellt_am).getTime()
    if (t >= heute) s.heute++
    if (t >= d7) s.d7++
    if (t >= d30) s.d30++
    if (l.telefon) s.mitTelefon++
  }
  return s
}

function tagesReihe(leads, tage = 14) {
  const reihe = []
  for (let i = tage - 1; i >= 0; i--) {
    const d = dayStart(i)
    reihe.push({ key: d.toDateString(), d, n: 0 })
  }
  const index = Object.fromEntries(reihe.map((r, i) => [r.key, i]))
  for (const l of leads) {
    const k = new Date(l.erstellt_am).toDateString()
    if (k in index) reihe[index[k]].n++
  }
  return reihe
}

function topAnliegen(leads, max = 5) {
  const map = {}
  for (const l of leads) {
    const raw = String(l.anliegen || '').trim()
    if (!raw) continue
    const key = raw.toLowerCase()
    if (!map[key]) map[key] = { label: raw.charAt(0).toUpperCase() + raw.slice(1), n: 0 }
    map[key].n++
  }
  return Object.values(map).sort((a, b) => b.n - a.n).slice(0, max)
}

function parseGespraech(text) {
  const lines = String(text || '').replace(/\s*LEAD_DATA:[\s\S]*?\}/g, '').split('\n')
  const msgs = []
  const besucher = /^(besucher|user|kunde)\s*:\s*/i
  const bot = /^(chatfield|voxaro|assistant|assistent|bot)\s*:\s*/i
  for (const line of lines) {
    if (besucher.test(line)) msgs.push({ who: 'v', text: line.replace(besucher, '') })
    else if (bot.test(line)) msgs.push({ who: 'b', text: line.replace(bot, '') })
    else if (msgs.length && line.trim()) msgs[msgs.length - 1].text += '\n' + line
  }
  return msgs.filter(m => m.text.trim())
}

const fmt = iso => new Date(iso).toLocaleString('de-CH', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const fmtTag = iso => new Date(iso).toLocaleDateString('de-CH', { day: '2-digit', month: '2-digit', year: 'numeric' })
const istNeu = iso => Date.now() - new Date(iso).getTime() < 86400000

/* ---------------- Bausteine ---------------- */

function StatReihe({ leads }) {
  const s = berechneStats(leads)
  return (
    <div className="stats">
      <div className="stat">
        <div className="stat-label">Leads total</div>
        <div className="stat-value accent">{s.total}</div>
        <div className="stat-note">{s.mitTelefon} mit Telefonnummer</div>
      </div>
      <div className="stat">
        <div className="stat-label">Heute</div>
        <div className="stat-value">{s.heute}</div>
        <div className="stat-note">seit Mitternacht</div>
      </div>
      <div className="stat">
        <div className="stat-label">Letzte 7 Tage</div>
        <div className="stat-value">{s.d7}</div>
        <div className="stat-note">inkl. heute</div>
      </div>
      <div className="stat">
        <div className="stat-label">Letzte 30 Tage</div>
        <div className="stat-value">{s.d30}</div>
        <div className="stat-note">inkl. heute</div>
      </div>
    </div>
  )
}

function Diagramm({ leads }) {
  const reihe = tagesReihe(leads, 14)
  const max = Math.max(1, ...reihe.map(r => r.n))
  return (
    <div className="panel panel-pad">
      <h3 className="panel-title">Leads pro Tag, letzte 14 Tage</h3>
      <div className="chart" role="img" aria-label="Leads pro Tag der letzten 14 Tage">
        {reihe.map(r => (
          <div className="bar-col" key={r.key} title={`${r.d.toLocaleDateString('de-CH')}: ${r.n} Lead${r.n === 1 ? '' : 's'}`}>
            <div className="bar-num">{r.n > 0 ? r.n : ''}</div>
            <div className={'bar' + (r.n === 0 ? ' zero' : '')} style={{ height: `${(r.n / max) * 100}%` }} />
            <div className="bar-day">{r.d.toLocaleDateString('de-CH', { day: '2-digit', month: '2-digit' })}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Anliegen({ leads }) {
  const top = topAnliegen(leads)
  const max = Math.max(1, ...top.map(t => t.n))
  return (
    <div className="panel panel-pad">
      <h3 className="panel-title">Häufigste Anliegen</h3>
      {top.length === 0 ? (
        <div className="muted">Noch keine Anliegen erfasst.</div>
      ) : (
        <ul className="topics">
          {top.map(t => (
            <li className="topic" key={t.label}>
              <span className="topic-name">{t.label}</span>
              <span className="topic-n">{t.n}</span>
              <span className="topic-track"><span className="topic-fill" style={{ width: `${(t.n / max) * 100}%`, display: 'block' }} /></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function LeadsTabelle({ leads, kundenMap, zeigeKunde, onOpen, leerText }) {
  if (leads.length === 0) return <div className="empty">{leerText || 'Noch keine Leads.'}</div>
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Telefon</th>
            <th>Anliegen</th>
            {zeigeKunde && <th>Kunde</th>}
            <th>Eingegangen</th>
          </tr>
        </thead>
        <tbody>
          {leads.map(l => (
            <tr key={l.id} className="click" onClick={() => onOpen(l)}>
              <td>
                {istNeu(l.erstellt_am) && <span className="new-dot" title="Neu (letzte 24 Std.)" />}
                <strong>{l.besucher_name || 'Anonym'}</strong>
              </td>
              <td>
                {l.telefon
                  ? <a href={`tel:${l.telefon.replace(/\s/g, '')}`} onClick={e => e.stopPropagation()}>{l.telefon}</a>
                  : <span className="dim">nicht angegeben</span>}
              </td>
              <td className="ellip">{l.anliegen || <span className="dim">nicht angegeben</span>}</td>
              {zeigeKunde && (
                <td>
                  {l.kunden_id && kundenMap[l.kunden_id]
                    ? <span className="chip blue">{kundenMap[l.kunden_id].name}</span>
                    : <span className="chip">Chatfield-Website</span>}
                </td>
              )}
              <td className="dim">{fmt(l.erstellt_am)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function LeadDetail({ lead, kundenMap, zeigeKunde, onClose }) {
  const convo = parseGespraech(lead.gespraech)
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label={`Lead ${lead.besucher_name || 'Anonym'}`}>
        <div className="drawer-head">
          <div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{lead.besucher_name || 'Anonym'}</div>
            <div className="dim">{fmt(lead.erstellt_am)}</div>
          </div>
          <button className="x" onClick={onClose} aria-label="Schliessen">×</button>
        </div>
        <div className="drawer-body">
          <dl className="kv">
            <dt>Telefon</dt>
            <dd>{lead.telefon ? <a href={`tel:${lead.telefon.replace(/\s/g, '')}`}>{lead.telefon}</a> : <span className="muted">nicht angegeben</span>}</dd>
            <dt>Anliegen</dt>
            <dd>{lead.anliegen || <span className="muted">nicht angegeben</span>}</dd>
            {zeigeKunde && (
              <>
                <dt>Kunde</dt>
                <dd>{lead.kunden_id && kundenMap[lead.kunden_id] ? kundenMap[lead.kunden_id].name : 'Chatfield-Website'}</dd>
              </>
            )}
          </dl>
          <h3 className="panel-title">Gesprächsverlauf</h3>
          {convo.length === 0 ? (
            <div className="muted">Kein Gesprächsverlauf gespeichert.</div>
          ) : (
            <div className="convo">
              {convo.map((m, i) => <div key={i} className={'bubble ' + m.who}>{m.text}</div>)}
            </div>
          )}
        </div>
      </aside>
    </>
  )
}

function PasswortFormular({ api, modus, kundenId }) {
  const [alt, setAlt] = useState('')
  const [neu, setNeu] = useState('')
  const [neu2, setNeu2] = useState('')
  const [status, setStatus] = useState(null)
  const [laeuft, setLaeuft] = useState(false)

  async function speichern(e) {
    e.preventDefault()
    setStatus(null)
    if (neu.length < 8) return setStatus({ err: 'Das neue Passwort braucht mindestens 8 Zeichen.' })
    if (neu !== neu2) return setStatus({ err: 'Die beiden neuen Passwörter stimmen nicht überein.' })
    setLaeuft(true)
    const body = modus === 'admin' ? { kunden_id: kundenId, neu } : { alt, neu }
    const res = await api('/api/passwort', { method: 'POST', body: JSON.stringify(body) })
    setLaeuft(false)
    if (res && res.ok) {
      setStatus({ ok: modus === 'admin' ? 'Passwort gesetzt. Teile es dem Kunden auf sicherem Weg mit.' : 'Passwort geändert.' })
      setAlt(''); setNeu(''); setNeu2('')
    } else {
      setStatus({ err: (res && res.error) || 'Passwort konnte nicht gespeichert werden.' })
    }
  }

  return (
    <form onSubmit={speichern} style={{ maxWidth: 380 }}>
      {status?.ok && <div className="msg ok">{status.ok}</div>}
      {status?.err && <div className="msg err">{status.err}</div>}
      {modus !== 'admin' && (
        <div className="field">
          <label htmlFor="pw-alt">Aktuelles Passwort</label>
          <input id="pw-alt" className="input" type="password" autoComplete="current-password" value={alt} onChange={e => setAlt(e.target.value)} required />
        </div>
      )}
      <div className="field">
        <label htmlFor="pw-neu">Neues Passwort (mind. 8 Zeichen)</label>
        <input id="pw-neu" className="input" type="password" autoComplete="new-password" value={neu} onChange={e => setNeu(e.target.value)} required />
      </div>
      <div className="field">
        <label htmlFor="pw-neu2">Neues Passwort wiederholen</label>
        <input id="pw-neu2" className="input" type="password" autoComplete="new-password" value={neu2} onChange={e => setNeu2(e.target.value)} required />
      </div>
      <button className="btn btn-primary" disabled={laeuft}>
        {laeuft ? 'Wird gespeichert …' : modus === 'admin' ? 'Passwort setzen' : 'Passwort ändern'}
      </button>
    </form>
  )
}

function NeuerKunde({ api, onErstellt }) {
  const leer = { name: '', email: '', branche: '', login_email: '', login_passwort: '' }
  const [f, setF] = useState(leer)
  const [status, setStatus] = useState(null)
  const [laeuft, setLaeuft] = useState(false)

  async function erstellen(e) {
    e.preventDefault()
    setStatus(null)
    setLaeuft(true)
    const res = await api('/api/kunden', { method: 'POST', body: JSON.stringify(f) })
    setLaeuft(false)
    if (res && res.id) {
      onErstellt(res)
      setF(leer)
      setStatus({ ok: `${res.name} ist angelegt. Login: ${res.login_email}` })
    } else {
      setStatus({ err: (res && res.error) || 'Kunde konnte nicht angelegt werden.' })
    }
  }

  const felder = [
    { key: 'name', label: 'Firmenname', ph: 'Zahnarztpraxis Müller', req: true },
    { key: 'branche', label: 'Branche', ph: 'Zahnarzt' },
    { key: 'email', label: 'E-Mail (intern)', ph: 'info@praxis-mueller.ch', type: 'email' },
    { key: 'login_email', label: 'Login-E-Mail für den Kunden', ph: 'login@praxis-mueller.ch', req: true, type: 'email' },
    { key: 'login_passwort', label: 'Start-Passwort (mind. 8 Zeichen)', ph: 'Kunde kann es danach selbst ändern', req: true },
  ]

  return (
    <div className="panel panel-pad" style={{ marginBottom: 16 }}>
      <h3 className="panel-title">Neuen Kunden anlegen</h3>
      {status?.ok && <div className="msg ok">{status.ok}</div>}
      {status?.err && <div className="msg err">{status.err}</div>}
      <form onSubmit={erstellen} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0 16px' }}>
        {felder.map(x => (
          <div className="field" key={x.key}>
            <label htmlFor={'nk-' + x.key}>{x.label}{x.req ? ' *' : ''}</label>
            <input id={'nk-' + x.key} className="input" type={x.type || 'text'} placeholder={x.ph} required={x.req}
              value={f[x.key]} onChange={e => setF({ ...f, [x.key]: e.target.value })} />
          </div>
        ))}
        <div style={{ gridColumn: '1 / -1' }}>
          <button className="btn btn-primary" disabled={laeuft}>{laeuft ? 'Wird angelegt …' : 'Kunde anlegen'}</button>
        </div>
      </form>
    </div>
  )
}

/* ---------------- Seite ---------------- */

export default function Dashboard() {
  const router = useRouter()
  const [session, setSession] = useState(null)
  const [leads, setLeads] = useState([])
  const [kunden, setKunden] = useState([])
  const [laden, setLaden] = useState(true)
  const [ansicht, setAnsicht] = useState('uebersicht')
  const [detailId, setDetailId] = useState(null)
  const [offenerLead, setOffenerLead] = useState(null)
  const [suche, setSuche] = useState('')
  const [zeigeNeu, setZeigeNeu] = useState(false)

  const logout = useCallback(() => {
    ['cf_token', 'cf_rolle', 'cf_name', 'cf_kunden_id'].forEach(k => localStorage.removeItem(k))
    router.push('/login')
  }, [router])

  const api = useCallback(async (pfad, opts = {}) => {
    const token = localStorage.getItem('cf_token')
    const res = await fetch(pfad, {
      ...opts,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(opts.headers || {}) }
    })
    if (res.status === 401) { logout(); return null }
    return res.json().catch(() => null)
  }, [logout])

  useEffect(() => {
    const token = localStorage.getItem('cf_token')
    if (!token) { router.push('/login'); return }
    const s = {
      rolle: localStorage.getItem('cf_rolle'),
      name: localStorage.getItem('cf_name'),
      kundenId: localStorage.getItem('cf_kunden_id'),
    }
    setSession(s)
    Promise.all([api('/api/leads'), api('/api/kunden')]).then(([l, k]) => {
      setLeads(Array.isArray(l) ? l : [])
      setKunden(Array.isArray(k) ? k : [])
      setLaden(false)
    })
  }, [api, router])

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') setOffenerLead(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const kundenMap = useMemo(() => Object.fromEntries(kunden.map(k => [k.id, k])), [kunden])
  const leadsProKunde = useMemo(() => {
    const m = {}
    for (const l of leads) if (l.kunden_id) (m[l.kunden_id] = m[l.kunden_id] || []).push(l)
    return m
  }, [leads])

  const gefiltert = useMemo(() => {
    const q = suche.trim().toLowerCase()
    if (!q) return leads
    return leads.filter(l =>
      [l.besucher_name, l.telefon, l.anliegen, kundenMap[l.kunden_id]?.name]
        .some(v => String(v || '').toLowerCase().includes(q)))
  }, [leads, suche, kundenMap])

  if (!session) return null
  const istAdmin = session.rolle === 'admin'
  const profil = !istAdmin ? kunden[0] : null

  function wechsle(v) { setAnsicht(v); setDetailId(null); setZeigeNeu(false) }

  const navItems = istAdmin
    ? [['uebersicht', 'Übersicht'], ['leads', 'Leads', leads.length], ['kunden', 'Kunden', kunden.length]]
    : [['uebersicht', 'Übersicht'], ['leads', 'Leads', leads.length], ['einstellungen', 'Einstellungen']]

  const detailKunde = detailId ? kundenMap[detailId] : null
  const detailLeads = detailId ? (leadsProKunde[detailId] || []) : []

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          Chatfield <span>AI</span>
          {istAdmin && <span className="role">ADMIN</span>}
        </div>
        {navItems.map(([key, label, count]) => (
          <button key={key} className={'nav-btn' + (ansicht === key ? ' active' : '')} onClick={() => wechsle(key)}>
            <span>{label}</span>
            {count !== undefined && <span className="nav-count">{count}</span>}
          </button>
        ))}
        <div className="side-foot">
          <div>
            <div className="side-user">{session.name}</div>
            <div className="side-sub">{istAdmin ? 'Administrator' : 'Kundenkonto'}</div>
          </div>
          <button className="btn" onClick={logout}>Abmelden</button>
        </div>
      </aside>

      <main className="main">
        {laden ? (
          <div className="empty">Daten werden geladen …</div>
        ) : (
          <>
            {/* Übersicht */}
            {ansicht === 'uebersicht' && (
              <>
                <div className="page-head">
                  <div>
                    <h1 className="page-title">{istAdmin ? 'Übersicht' : `Hallo, ${session.name}`}</h1>
                    <p className="page-sub">{istAdmin ? 'Alle Kunden und alle Leads auf einen Blick.' : 'So läuft Ihr Chat-Assistent.'}</p>
                  </div>
                </div>
                <StatReihe leads={leads} />
                <div className="grid-2">
                  <Diagramm leads={leads} />
                  <Anliegen leads={leads} />
                </div>
                <div className="panel">
                  <div className="toolbar" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>Neueste Leads</strong>
                    <button className="btn" onClick={() => wechsle('leads')}>Alle Leads ansehen</button>
                  </div>
                  <LeadsTabelle leads={leads.slice(0, 6)} kundenMap={kundenMap} zeigeKunde={istAdmin} onOpen={setOffenerLead}
                    leerText="Noch keine Leads. Sobald jemand im Chat Name und Telefonnummer hinterlässt, erscheint er hier." />
                </div>
              </>
            )}

            {/* Leads */}
            {ansicht === 'leads' && (
              <>
                <div className="page-head">
                  <div>
                    <h1 className="page-title">Leads</h1>
                    <p className="page-sub">{leads.length} Anfragen insgesamt. Zeile anklicken für den ganzen Gesprächsverlauf.</p>
                  </div>
                </div>
                <div className="panel">
                  <div className="toolbar">
                    <input className="input" placeholder="Suchen nach Name, Telefon, Anliegen …" value={suche} onChange={e => setSuche(e.target.value)} aria-label="Leads durchsuchen" />
                  </div>
                  <LeadsTabelle leads={gefiltert} kundenMap={kundenMap} zeigeKunde={istAdmin} onOpen={setOffenerLead}
                    leerText={suche ? 'Kein Lead passt zur Suche.' : 'Noch keine Leads.'} />
                </div>
              </>
            )}

            {/* Kunden-Liste (Admin) */}
            {ansicht === 'kunden' && istAdmin && !detailKunde && (
              <>
                <div className="page-head">
                  <div>
                    <h1 className="page-title">Kunden</h1>
                    <p className="page-sub">Kunden anklicken für Statistiken, Leads und Zugang.</p>
                  </div>
                  <button className="btn btn-primary" onClick={() => setZeigeNeu(!zeigeNeu)}>
                    {zeigeNeu ? 'Formular schliessen' : 'Neuer Kunde'}
                  </button>
                </div>
                {zeigeNeu && <NeuerKunde api={api} onErstellt={k => setKunden([k, ...kunden])} />}
                <div className="panel">
                  {kunden.length === 0 ? (
                    <div className="empty">Noch keine Kunden. Leg oben den ersten an.</div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr><th>Kunde</th><th>Branche</th><th>Leads</th><th>Letzte 7 Tage</th><th>Letzter Lead</th><th>Login</th></tr>
                        </thead>
                        <tbody>
                          {kunden.map(k => {
                            const kl = leadsProKunde[k.id] || []
                            const s = berechneStats(kl)
                            return (
                              <tr key={k.id} className="click" onClick={() => setDetailId(k.id)}>
                                <td><strong>{k.name}</strong></td>
                                <td className="muted">{k.branche || '–'}</td>
                                <td><strong>{s.total}</strong></td>
                                <td>{s.d7}</td>
                                <td className="dim">{kl[0] ? fmt(kl[0].erstellt_am) : 'noch keiner'}</td>
                                <td className="dim">{k.login_email}</td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Kunden-Detail (Admin) */}
            {ansicht === 'kunden' && istAdmin && detailKunde && (
              <>
                <button className="back" onClick={() => setDetailId(null)}>← Alle Kunden</button>
                <div className="page-head">
                  <div>
                    <h1 className="page-title">{detailKunde.name}</h1>
                    <p className="page-sub">
                      {[detailKunde.branche, `Kunde seit ${fmtTag(detailKunde.erstellt_am)}`].filter(Boolean).join(', ')}
                    </p>
                  </div>
                </div>
                <StatReihe leads={detailLeads} />
                <div className="grid-2">
                  <Diagramm leads={detailLeads} />
                  <Anliegen leads={detailLeads} />
                </div>
                <div className="panel" style={{ marginBottom: 16 }}>
                  <div className="toolbar"><strong>Leads von {detailKunde.name}</strong></div>
                  <LeadsTabelle leads={detailLeads} kundenMap={kundenMap} zeigeKunde={false} onOpen={setOffenerLead}
                    leerText="Für diesen Kunden ist noch kein Lead eingegangen." />
                </div>
                <div className="grid-2">
                  <div className="panel panel-pad">
                    <h3 className="panel-title">Zugang zum Dashboard</h3>
                    <dl className="kv" style={{ marginBottom: 0 }}>
                      <dt>Login-E-Mail</dt><dd>{detailKunde.login_email}</dd>
                      <dt>Kontakt</dt><dd>{detailKunde.email || <span className="muted">nicht hinterlegt</span>}</dd>
                      <dt>Kunden-ID</dt><dd className="dim" style={{ wordBreak: 'break-all' }}>{detailKunde.id}</dd>
                    </dl>
                  </div>
                  <div className="panel panel-pad">
                    <h3 className="panel-title">Passwort für Kunden neu setzen</h3>
                    <PasswortFormular api={api} modus="admin" kundenId={detailKunde.id} />
                  </div>
                </div>
              </>
            )}

            {/* Einstellungen (Kunde) */}
            {ansicht === 'einstellungen' && !istAdmin && (
              <>
                <div className="page-head">
                  <div>
                    <h1 className="page-title">Einstellungen</h1>
                    <p className="page-sub">Ihr Konto und Ihr Passwort.</p>
                  </div>
                </div>
                <div className="grid-2">
                  <div className="panel panel-pad">
                    <h3 className="panel-title">Passwort ändern</h3>
                    <PasswortFormular api={api} modus="kunde" />
                  </div>
                  <div className="panel panel-pad">
                    <h3 className="panel-title">Konto</h3>
                    <dl className="kv" style={{ marginBottom: 0 }}>
                      <dt>Firma</dt><dd>{profil?.name || session.name}</dd>
                      <dt>Branche</dt><dd>{profil?.branche || <span className="muted">nicht hinterlegt</span>}</dd>
                      <dt>Login-E-Mail</dt><dd>{profil?.login_email || '–'}</dd>
                    </dl>
                    <p className="dim" style={{ marginTop: 16 }}>
                      Fragen zum Assistenten? <a href="mailto:lev@chatfield-ai.ch">lev@chatfield-ai.ch</a>
                    </p>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </main>

      {offenerLead && (
        <LeadDetail lead={offenerLead} kundenMap={kundenMap} zeigeKunde={istAdmin} onClose={() => setOffenerLead(null)} />
      )}
    </div>
  )
}
