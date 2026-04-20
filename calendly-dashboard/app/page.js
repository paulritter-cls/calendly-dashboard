'use client'
import { useState } from 'react'
import styles from './page.module.css'

async function calendlyGet(path, queryString, token) {
  const params = new URLSearchParams({ path })
  if (queryString) params.set('query', queryString)
  const res = await fetch('/api/calendly?' + params.toString(), {
    headers: { 'x-calendly-token': token },
  })
  if (!res.ok) throw new Error(`API error ${res.status} on ${path}`)
  return res.json()
}

function fmtTime(iso) {
  return new Date(iso).toLocaleString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  })
}

function badgeClass(name) {
  if (/intro|discovery|coffee/i.test(name)) return styles.badgeGreen
  if (/demo|review|check/i.test(name)) return styles.badgeBlue
  if (/interview|screen/i.test(name)) return styles.badgeAmber
  return styles.badgeGray
}

const HEAT = ['#E6F1FB', '#B5D4F4', '#378ADD', '#185FA5']

export default function Home() {
  const [token, setToken] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  async function connect() {
    if (!token.trim()) return
    setError('')
    setStatus('Connecting...')
    setLoading(true)
    setData(null)
    try {
      const me = await calendlyGet('/users/me', '', token)
      const userUri = me.resource.uri
      const name = me.resource.name
      setStatus(`Connected as ${name}`)

      const now = new Date()
      const ago30 = new Date(now - 30 * 86400000).toISOString()
      const ahead30 = new Date(+now + 30 * 86400000).toISOString()

      const [upcomingRes, pastRes, typesRes] = await Promise.all([
        calendlyGet('/scheduled_events', new URLSearchParams({
          user: userUri, status: 'active',
          min_start_time: now.toISOString(), max_start_time: ahead30,
          count: '50', sort: 'start_time:asc',
        }).toString(), token),
        calendlyGet('/scheduled_events', new URLSearchParams({
          user: userUri, status: 'active',
          min_start_time: ago30, max_start_time: now.toISOString(),
          count: '50', sort: 'start_time:desc',
        }).toString(), token),
        calendlyGet('/event_types', new URLSearchParams({ user: userUri, count: '50' }).toString(), token),
      ])

      const upcoming = upcomingRes.collection || []
      const past = pastRes.collection || []
      const types = (typesRes.collection || []).filter(t => t.active)
      setData({ upcoming, past, types, now })
    } catch (e) {
      setError('Connection failed: ' + e.message)
      setStatus('')
    } finally {
      setLoading(false)
    }
  }

  function renderDashboard() {
    const { upcoming, past, types, now } = data
    const all = [...past, ...upcoming]

    const typeCount = {}
    all.forEach(e => { typeCount[e.name] = (typeCount[e.name] || 0) + 1 })
    const sorted = Object.entries(typeCount).sort((a, b) => b[1] - a[1])
    const max = sorted[0]?.[1] || 1

    const nextEvent = upcoming[0]
    const nextStr = nextEvent
      ? new Date(nextEvent.start_time).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
      : 'None'

    const weekStart = new Date(now)
    weekStart.setDate(now.getDate() - now.getDay())
    weekStart.setHours(0, 0, 0, 0)
    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart)
      d.setDate(weekStart.getDate() + i)
      return d
    })
    const weekCounts = weekDays.map(d =>
      all.filter(e => new Date(e.start_time).toDateString() === d.toDateString()).length
    )

    const BAR_COLORS = ['#185FA5', '#0F6E56', '#854F0B', '#993C1D', '#533AB7']

    return (
      <div>
        <div className={styles.sectionLabel}>Overview</div>
        <div className={styles.metricGrid}>
          {[
            { label: 'Upcoming (30d)', value: upcoming.length },
            { label: 'Completed (30d)', value: past.length },
            { label: 'Active event types', value: types.length },
            { label: 'Next meeting', value: nextStr, small: true },
          ].map(m => (
            <div key={m.label} className={styles.metricCard}>
              <div className={styles.metricLabel}>{m.label}</div>
              <div className={styles.metricValue} style={m.small ? { fontSize: 14, marginTop: 4 } : {}}>{m.value}</div>
            </div>
          ))}
        </div>

        <div className={styles.twoCol}>
          <div className={styles.card}>
            <div className={styles.sectionLabel}>Meetings by type</div>
            {sorted.length === 0 && <div className={styles.empty}>No meetings found</div>}
            {sorted.slice(0, 6).map(([name, count], i) => (
              <div key={name} className={styles.barRow}>
                <div className={styles.barLabel} title={name}>{name}</div>
                <div className={styles.barTrack}>
                  <div className={styles.barFill} style={{ width: `${Math.round(count / max * 100)}%`, background: BAR_COLORS[i % BAR_COLORS.length] }} />
                </div>
                <div className={styles.barCount}>{count}</div>
              </div>
            ))}
          </div>

          <div className={styles.card}>
            <div className={styles.sectionLabel}>Activity this week</div>
            <div className={styles.dayLabels}>
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                <div key={d} className={styles.dayLabel}>{d}</div>
              ))}
            </div>
            <div className={styles.dayGrid}>
              {weekDays.map((d, i) => {
                const cnt = weekCounts[i]
                const isToday = d.toDateString() === now.toDateString()
                return (
                  <div key={i} className={styles.dayCell}
                    style={{ background: HEAT[Math.min(cnt, 3)], outline: isToday ? '2px solid #185FA5' : 'none' }}
                    title={`${d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}: ${cnt} meeting(s)`}>
                    <span style={{ color: cnt > 0 ? '#0C447C' : '#B4B2A9', fontSize: 11 }}>{d.getDate()}</span>
                  </div>
                )
              })}
            </div>
            <div className={styles.heatLegend}>
              {[['#E6F1FB', '0'], ['#B5D4F4', '1'], ['#378ADD', '2'], ['#185FA5', '3+']].map(([c, l]) => (
                <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: c, display: 'inline-block' }} />
                  <span className={styles.heatLabel}>{l}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.sectionLabel}>Upcoming meetings</div>
          {upcoming.length === 0 && <div className={styles.empty}>No upcoming meetings</div>}
          {upcoming.slice(0, 8).map((e, i) => (
            <div key={i} className={styles.timelineItem}>
              <div className={styles.tlDot} />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className={styles.tlTitle}>{e.name}</span>
                  <span className={`${styles.badge} ${badgeClass(e.name)}`}>{e.duration} min</span>
                </div>
                <div className={styles.tlTime}>{fmtTime(e.start_time)}</div>
              </div>
            </div>
          ))}
        </div>

        <div className={styles.card}>
          <div className={styles.sectionLabel}>Recent meetings</div>
          {past.length === 0 && <div className={styles.empty}>No recent meetings</div>}
          {past.slice(0, 6).map((e, i) => (
            <div key={i} className={styles.timelineItem}>
              <div className={`${styles.tlDot} ${styles.tlDotPast}`} />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className={styles.tlTitle}>{e.name}</span>
                  <span className={`${styles.badge} ${badgeClass(e.name)}`}>{e.duration} min</span>
                </div>
                <div className={styles.tlTime}>{fmtTime(e.start_time)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <main className={styles.main}>
      <h1 className={styles.heading}>Calendly dashboard</h1>

      <div className={styles.tokenSection}>
        <div className={styles.sectionLabel}>Connect to Calendly</div>
        <p className={styles.tokenHint}>
          Generate a personal access token at{' '}
          <a href="https://calendly.com/integrations/api_webhooks" target="_blank" rel="noreferrer">
            calendly.com/integrations/api_webhooks
          </a>
        </p>
        <div className={styles.tokenRow}>
          <input
            type="password"
            placeholder="Paste your token here"
            value={token}
            onChange={e => setToken(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && connect()}
            className={styles.tokenInput}
          />
          <button onClick={connect} disabled={loading} className={styles.connectBtn}>
            {loading ? 'Loading...' : 'Connect'}
          </button>
        </div>
        {status && <div className={styles.connStatus}>{status}</div>}
      </div>

      {error && <div className={styles.errorBox}>{error}</div>}
      {data && renderDashboard()}
    </main>
  )
}
