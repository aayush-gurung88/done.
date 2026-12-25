import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'

const API_URL = 'https://done-2rvj.onrender.com'
const today = new Date()

function getAuthHeaders() {
  const token = localStorage.getItem('token')
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  }
}

function Calendar() {
  const auth = useAuth()
  const userInitial = auth.user?.email?.charAt(0).toUpperCase() || 'U'
  const navigate = useNavigate()

  const handleLogout = () => {
    auth.signOut()
    navigate('/login')
  }

const [currentYear, setCurrentYear] = useState(today.getFullYear())
const [currentMonth, setCurrentMonth] = useState(today.getMonth())
const [selectedDay, setSelectedDay] = useState(null)
const [entries, setEntries] = useState({})
const [entriesStatus, setEntriesStatus] = useState('loading')
const [entriesError, setEntriesError] = useState('')
const [loadAttempt, setLoadAttempt] = useState(0)
const [streak, setStreak] = useState(0)

const [panelOpen, setPanelOpen] = useState(false)
const dialogRef = useRef(null)
const closeButtonRef = useRef(null)
const savingRef = useRef(false)
const [saveFeedback, setSaveFeedback] = useState({ status: 'idle', message: '' })

const [quote, setQuote] = useState('')
const [quoteAuthor, setQuoteAuthor] = useState('')
const [time, setTime] = useState(new Date())

const editor = useEditor({
  extensions: [StarterKit],
  shouldRerenderOnTransaction: true,
  editorProps: { attributes: { role: 'textbox', 'aria-label': 'Daily entry', 'aria-multiline': 'true' } },
  content: '',
  editable: true,
  onUpdate: () => {
    setSaveFeedback(previous => previous.status === 'saved'
      ? { status: 'dirty', message: 'You have unsaved changes.' }
      : previous)
  },
})

useEffect(() => {
  if (!panelOpen) return

  const previousFocus = document.activeElement
  closeButtonRef.current?.focus()

  const handleDialogKeyDown = event => {
    if (event.key === 'Escape') {
      event.preventDefault()
      if (savingRef.current) return
      setSelectedDay(null)
      setPanelOpen(false)
      return
    }
    if (event.key !== 'Tab' || !dialogRef.current) return

    const focusable = Array.from(dialogRef.current.querySelectorAll(
      'button:not(:disabled), [href], input:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]'
    )).filter(element => element.getClientRects().length > 0)
    if (!focusable.length) {
      event.preventDefault()
      return
    }

    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && (document.activeElement === first || !dialogRef.current.contains(document.activeElement))) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current.contains(document.activeElement))) {
      event.preventDefault()
      first.focus()
    }
  }

  document.addEventListener('keydown', handleDialogKeyDown)
  return () => {
    document.removeEventListener('keydown', handleDialogKeyDown)
    if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus()
  }
}, [panelOpen])

// useState(new Date()) — stores the current time in React state
// setInterval(() => setTime(new Date()), 1000) — every 1000 milliseconds (1 second) it updates the time state with the current time
// Every time state updates → React re-renders → clock shows new time
// return () => clearInterval(timer) — when the component unmounts, the interval is cleared so it doesn't keep running in the background and cause memory leaks


useEffect(() => {
  const timer = setInterval(() => setTime(new Date()), 1000)
  return () => clearInterval(timer)
}, [])

useEffect(() => {
  const stored = localStorage.getItem('daily_quote')
  const storedTime = localStorage.getItem('daily_quote_time')
  const tenHours = 10 * 60 * 60 * 1000

  if (stored && storedTime && Date.now() - parseInt(storedTime) < tenHours) {
    const parsed = JSON.parse(stored)
    setQuote(parsed.q)
    setQuoteAuthor(parsed.a)
  } else {

     fetch('https://dummyjson.com/quotes/random')
  .then(res => res.json())
  .then(data => {
    setQuote(data.quote)
    setQuoteAuthor(data.author)
    localStorage.setItem('daily_quote', JSON.stringify({ q: data.quote, a: data.author }))
    localStorage.setItem('daily_quote_time', Date.now().toString())
  })
  .catch(() => {
    setQuote('Make each day your masterpiece.')
    setQuoteAuthor('John Wooden')
  })
  }
}, [])

const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December']
const weekdays = ['Su','Mo','Tu','We','Th','Fr','Sa']
const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const hours = time.getHours() % 12 || 12

useEffect(() => {
  if (!editor) return
  const isReadOnly = selectedDay && isPast(currentYear, currentMonth, selectedDay)
  editor.setEditable(!isReadOnly)
  editor.view.dom.setAttribute('aria-readonly', String(Boolean(isReadOnly)))
}, [selectedDay, editor, currentMonth, currentYear])

useEffect(() => {
  const controller = new AbortController()
  let active = true
  const timeout = setTimeout(() => controller.abort(), 30000)

  async function loadEntries() {
    try {
      const res = await fetch(`${API_URL}/entries`, {
        headers: getAuthHeaders(),
        signal: controller.signal,
      })
      if (!res.ok) {
        const error = new Error('Could not load entries')
        error.status = res.status
        throw error
      }

      const data = await res.json()
      if (!Array.isArray(data)) throw new Error('Unexpected entries response')

      const mapped = {}
      data.forEach(entry => {
        const date = new Date(entry.date)
        const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
        mapped[key] = { content: entry.content, id: entry.id }
      })
      if (!active) return
      setEntries(mapped)
      setStreak(calculateStreak(mapped))
      setEntriesError('')
      setEntriesStatus('loaded')
    } catch (error) {
      if (!active) return
      setEntriesError(error.status === 401
        ? 'Your session may have expired. Sign out and sign in again.'
        : 'We couldn’t load your entries. Check your connection and try again.')
      setEntriesStatus('error')
    } finally {
      clearTimeout(timeout)
    }
  }

  loadEntries()
  return () => {
    active = false
    clearTimeout(timeout)
    controller.abort()
  }
}, [loadAttempt])

function calculateStreak(entriesObj) {
  let count = 0
  const check = new Date()
  check.setHours(0, 0, 0, 0)

  while (true) {
    const key = `${check.getFullYear()}-${check.getMonth()}-${check.getDate()}`
    if (entriesObj[key]) {
      count++
      check.setDate(check.getDate() - 1)
    } else {
      break
    }
  }
  return count
}

const minutes = String(time.getMinutes()).padStart(2, '0')
const seconds = String(time.getSeconds()).padStart(2, '0')
const ampm = time.getHours() >= 12 ? 'PM' : 'AM'

function entryKey(y, m, d) { return `${y}-${m}-${d}` }
function isToday(y, m, d) { return y === today.getFullYear() && m === today.getMonth() && d === today.getDate() }
function isPast(y, m, d) { return new Date(y, m, d) < new Date(today.getFullYear(), today.getMonth(), today.getDate()) }
function isFuture(y, m, d) { return new Date(y, m, d) > new Date(today.getFullYear(), today.getMonth(), today.getDate()) }

async function saveEntry() {
  if (!editor || savingRef.current) return
  if (editor.isEmpty) {
    setSaveFeedback({ status: 'error', message: 'Write something before saving your entry.' })
    return
  }

  const content = editor.getHTML()
  const key = entryKey(currentYear, currentMonth, selectedDay)
  const existingEntry = entries[key]
  const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 20000)

  savingRef.current = true
  setSaveFeedback({ status: 'saving', message: 'Saving your entry…' })

  try {
    const res = await fetch(existingEntry?.id ? `${API_URL}/entries/${existingEntry.id}` : `${API_URL}/entries`, {
      method: existingEntry?.id ? 'PUT' : 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(existingEntry?.id ? { content } : { date: dateStr, content }),
      signal: controller.signal,
    })

    if (!res.ok) {
      let message = 'Could not save your entry. Your text is still here; please try again.'
      if (res.status === 401) {
        message = 'Your session may have expired. Copy your text, then sign in again.'
      } else if (res.status === 400 && !existingEntry?.id) {
        message = 'An entry may already exist for this day. Copy your text and reload to check before retrying.'
      }
      setSaveFeedback({ status: 'error', message })
      return
    }

    const data = await res.json()
    if (data.id == null) throw new Error('Missing entry ID')

    setEntries(previous => ({ ...previous, [key]: { content, id: data.id } }))
    setSaveFeedback(editor.getHTML() === content
      ? { status: 'saved', message: 'Entry saved.' }
      : { status: 'dirty', message: 'An earlier version was saved. You have unsaved changes.' })
  } catch {
    setSaveFeedback({
      status: 'error',
      message: 'Could not confirm the save. Your text is still here; check your connection and try again.',
    })
  } finally {
    clearTimeout(timeout)
    savingRef.current = false
  }
}

function changeMonth(dir) {
  let m = currentMonth + dir
  let y = currentYear
  if (m > 11) { m = 0; y++ }
  if (m < 0) { m = 11; y-- }
  setCurrentMonth(m)
  setCurrentYear(y)
  setSelectedDay(null)
  setPanelOpen(false)
}

const firstDay = new Date(currentYear, currentMonth, 1).getDay()
const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate()
const blanks = Array(firstDay).fill(null)
const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)

const calendarStyles = `
  .entry-overlay { display: flex; position: fixed; inset: 0; align-items: center; justify-content: center; background: rgba(0,0,0,0.7); padding: 24px; z-index: 1000; }
  .entry-dialog { width: min(560px, 100%); max-height: min(720px, calc(100vh - 48px)); max-height: min(720px, calc(100dvh - 48px)); overflow-y: auto; border-radius: 24px; background: #292524; box-shadow: 0 24px 60px rgba(0,0,0,0.5); position: relative; display: flex; flex-direction: column; padding: 32px; box-sizing: border-box; }
  .entry-close { position: absolute; top: 16px; right: 16px; display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; border: 1px solid #625952; border-radius: 12px; background: #332E2B; color: #F5F0E8; cursor: pointer; font-size: 24px; line-height: 1; }
  .entry-close:hover { background: #463F3A; }
  .entry-close:disabled, .save-button:disabled { opacity: 0.6; cursor: not-allowed; }
  .entry-close:focus-visible, .entry-format:focus-visible { outline: 3px solid #A7D9B7; outline-offset: 2px; }
  .entry-toolbar { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; padding-bottom: 14px; border-bottom: 1px solid #4B433D; }
  .entry-format { min-width: 44px; min-height: 44px; padding: 8px 12px; border: 1px solid #625952; border-radius: 9px; background: transparent; color: #D9D2CC; font-size: 14px; font-weight: 600; cursor: pointer; }
  .entry-format[aria-pressed="true"] { background: #1E3328; border-color: #6EAF85; color: #A7D9B7; }
  .entry-format:disabled { opacity: 0.5; cursor: not-allowed; }
  .entry-editor { flex: 1; overflow-y: auto; min-height: 180px; padding: 16px; border: 1px solid #4B433D; border-radius: 12px; background: #24211F; font-size: 15px; line-height: 1.8; color: #F5F0E8; font-family: 'DM Sans', sans-serif; }
  .entry-editor:focus-within { border-color: #6EAF85; }
  .entry-readonly { margin: 0 0 14px; padding: 10px 12px; border-radius: 9px; background: #1E3328; color: #B4D9C0; font-size: 13px; line-height: 1.5; }
  @media (max-width: 640px) {
    .entry-overlay { padding: 0; align-items: stretch; }
    .entry-dialog { width: 100%; max-height: 100vh; min-height: 100vh; max-height: 100dvh; min-height: 100dvh; border-radius: 0; padding: 24px 16px max(20px, env(safe-area-inset-bottom)); }
    .entry-editor { min-height: 120px; }
    .calendar-page { max-width: 100% !important; padding: 12px 8px !important; }
    .calendar-shell { border-radius: 18px !important; }
    .calendar-header { padding: 12px 14px !important; gap: 8px; }
    .calendar-header-actions { gap: 6px !important; }
    .calendar-header-actions .user-avatar { display: none !important; }
    .calendar-main { padding: 18px 8px 24px !important; }
    .calendar-overview { flex-direction: column !important; gap: 10px !important; }
    .calendar-quote, .calendar-clock { padding: 12px !important; }
      .calendar-grid { margin: 0 !important; padding: 12px 4px 14px !important; }
    .calendar-days { gap: 2px !important; }
    .day-cell-button { width: 100% !important; max-width: 46px; height: auto !important; aspect-ratio: 1; font-size: 14px !important; }
  }

  .entries-notice { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin: 0 0 16px; padding: 14px 16px; border: 1px solid #4B564B; border-radius: 14px; background: #252C26; color: #D9E8DC; font-size: 13px; line-height: 1.5; }
  .entries-notice-error { border-color: #845C55; background: #352927; color: #FFDAD4; }
  .entries-notice p { margin: 0; flex: 1 1 180px; }
  .entries-retry { flex-shrink: 0; border: 1px solid #A7D9B7; border-radius: 9px; background: transparent; color: #D9E8DC; padding: 8px 12px; font: inherit; cursor: pointer; }
  .entries-retry:focus-visible { outline: 3px solid #A7D9B7; outline-offset: 2px; }
  .entries-spinner { width: 16px; height: 16px; flex-shrink: 0; border: 2px solid #4D7C5F; border-top-color: #D9E8DC; border-radius: 50%; animation: entries-spin 0.8s linear infinite; }
  @keyframes entries-spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .entries-spinner { animation: none; } }
  .nav-arrow:hover { background: #3D3530; color: #F5F0E8 !important; }
  .nav-arrow:focus-visible, .save-button:focus-visible { outline: 3px solid #A7D9B7; outline-offset: 2px; }
  .day-cell-button { transition: background 0.15s, transform 0.15s, box-shadow 0.15s; }
  .day-cell-button:focus-visible { outline: 3px solid #A7D9B7; outline-offset: 3px; }
  .day-cell-button:disabled { opacity: 0.55; }
  .calendar-legend { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px 20px; margin-top: 18px; color: #B8B2AC; font-size: 12px; }
  .calendar-legend-item { display: inline-flex; align-items: center; gap: 7px; }
  .calendar-legend-today { width: 12px; height: 12px; background: #4D7C5F; border-radius: 50%; }
  .calendar-legend-entry { width: 7px; height: 7px; background: #8BD3A2; border-radius: 50%; }
  .calendar-legend-selected { width: 12px; height: 12px; border: 2px solid #A7D9B7; border-radius: 4px; }
  .day-cell-button:not(:disabled):hover { transform: translateY(-1px); }
  .past-day:hover { background: #1E3328; border-radius: 10px; }
  @keyframes soft-pulse { 0%, 100% { box-shadow: 0 2px 8px rgba(196,144,138,0.35); } 50% { box-shadow: 0 2px 16px rgba(196,144,138,0.6); } }
  .today-day { animation: soft-pulse 3s ease-in-out infinite; }
  .today-day[aria-pressed="true"] { animation: none; }
  .calendar-textarea::placeholder { color: #B7A29F; }
  .calendar-textarea:disabled { background: rgba(247,239,237,0.65); color: #9A7F7A; cursor: not-allowed; }
  .save-button { transition: background 0.2s, transform 0.15s; }
  .save-button:not(:disabled):hover { transform: translateY(-1px); }
  .ProseMirror { outline: none; min-height: 160px; }
  .ProseMirror p { margin: 0 0 8px 0; }
  .ProseMirror h1 { font-size: 20px; font-weight: 600; color: #2C2020; margin: 0 0 8px 0; }
  .ProseMirror h2 { font-size: 17px; font-weight: 600; color: #2C2020; margin: 0 0 8px 0; }
  .ProseMirror ul { list-style-type: disc !important; padding-left: 20px !important; }
  .ProseMirror ol { list-style-type: decimal !important; padding-left: 20px !important; }
  .ProseMirror li { display: list-item !important; }
  .ProseMirror ul { padding-left: 20px; margin: 0 0 8px 0; }
  .ProseMirror li { margin-bottom: 4px; }
  .ProseMirror strong { font-weight: 600; color: #2C2020; }
  .ProseMirror p.is-editor-empty:first-child::before { content: 'completed auth flow...'; color: #B7A29F; pointer-events: none; float: left; height: 0; }
  .ProseMirror { color: #F5F0E8 !important; }
  .ProseMirror h1 { color: #F5F0E8 !important; }
  .ProseMirror h2 { color: #F5F0E8 !important; }
  .ProseMirror strong { color: #F5F0E8 !important; }
  .ProseMirror p.is-editor-empty:first-child::before { color: #6B6560 !important; }
  @keyframes flip {
    0% { transform: rotateX(0deg); }
    50% { transform: rotateX(-90deg); }
    100% { transform: rotateX(0deg); }
  }
  .flip-card { animation: flip 0.6s ease-in-out; }
  .clock-digit {
    background: transparent;
    color: #B4D9C0;
    font-family: 'DM Sans', sans-serif;
    font-size: 16px;
    font-weight: 500;
    padding: 2px 1px;
    border-radius: 4px;
    min-width: 22px;
    text-align: center;
    letter-spacing: 1px;
  }
  .clock-separator {
    color: #4D7C5F;
    font-size: 16px;
    font-weight: 500;
    padding: 0 1px;
    align-self: center;
  }
  .clock-ampm {
    font-size: 11px;
    font-weight: 500;
    color: #A8A29E;
    align-self: flex-end;
    padding-bottom: 2px;
    letter-spacing: 0.08em;
  }
`

  return (
    <div className="calendar-page" style={{ margin: '0 auto', maxWidth: '92vw', minHeight: '100vh', alignItems: 'flex-start', background: '#1C1917', padding: '24px 16px', boxSizing: 'border-box', width: '100%' }}>
      <div className="calendar-shell" style={{ width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', border: '0.5px solid #3D3530', overflow: 'hidden', borderRadius: '28px', background: '#292524', boxShadow: '0 24px 60px rgba(0,0,0,0.08)' }}>
        <style>{calendarStyles}</style>
      
      <div className="calendar-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 32px', borderBottom: '0.5px solid #3D3530', background: '#292524', boxShadow: '0 1px 15px rgba(0,0,0,0.3)', zIndex: 1 }}>
        
        {/* Logo */}
        <div style={{ fontFamily: 'Lora, serif', fontSize: '20px', fontWeight: 700, color: '#F5F0E8', letterSpacing: '-0.02em' }}>
          done<span style={{ color: '#C4908A' }}>.</span>
        </div>

        {/* Right side */}
        <div className="calendar-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ fontSize: '12px', color: '#6EAF85', background: '#1E3328', border: '0.5px solid #4D7C5F', padding: '5px 12px', borderRadius: '20px', fontWeight: 500 }}>
            🌱 {entriesStatus === 'loaded' ? streak : '—'} day streak
          </div>
          <div className="user-avatar" style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#1E3328', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', fontWeight: 500, color: '#6EAF85' }}>
            {userInitial}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            style={{ background: 'transparent', border: '1px solid #3D3530', color: '#A8A29E', borderRadius: '12px', padding: '8px 12px', cursor: 'pointer', fontSize: '13px', fontWeight: 500 }}
          >
            Sign out
          </button>
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', gap: '20px' }}>

  <main className="calendar-main" style={{ flex: 1, minWidth: 0, maxWidth: '920px', width: '100%', margin: '0 auto', padding: '32px 34px 40px', boxSizing: 'border-box' }}>

    {/* Month nav */}
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 4px 18px' }}>
      <button type="button" aria-label="Previous month" className="nav-arrow" onClick={() => changeMonth(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#A8A29E', fontSize: '18px', padding: '6px 10px', borderRadius: '6px', transition: 'all 0.15s' }}>←</button>
      <h2 aria-live="polite" aria-atomic="true" style={{ fontFamily: 'Lora, serif', fontSize: '23px', fontWeight: 600, color: '#F5F0E8', margin: 0 }}>
        {monthNames[currentMonth]} {currentYear}
      </h2>
      <button type="button" aria-label="Next month" className="nav-arrow" onClick={() => changeMonth(1)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#A8A29E', fontSize: '18px', padding: '6px 10px', borderRadius: '6px', transition: 'all 0.15s' }}>→</button>
    </div>

    {entriesStatus === 'loading' && (
      <div className="entries-notice" role="status" aria-live="polite">
        <span className="entries-spinner" aria-hidden="true" />
        <p>Loading your entries…</p>
      </div>
    )}
    {entriesStatus === 'error' && (
      <div className="entries-notice entries-notice-error">
        <p role="status" aria-live="polite">{entriesError}</p>
        <button type="button" className="entries-retry" onClick={() => {
          setEntriesError('')
          setEntriesStatus('loading')
          setLoadAttempt(attempt => attempt + 1)
        }}>Try again</button>
      </div>
    )}
    {entriesStatus === 'loaded' && Object.keys(entries).length === 0 && (
      <div className="entries-notice">
        <p role="status">No entries yet. Select today on the calendar to write your first entry.</p>
        {(currentYear !== today.getFullYear() || currentMonth !== today.getMonth()) && (
          <button type="button" className="entries-retry" onClick={() => {
            setCurrentYear(today.getFullYear())
            setCurrentMonth(today.getMonth())
          }}>Go to today</button>
        )}
      </div>
    )}

    {/* Calendar grid */}
    <div aria-busy={entriesStatus === 'loading'} className="calendar-grid" style={{ background: '#302B28', border: '1px solid #4B433D', borderRadius: '22px', padding: '24px 18px', boxShadow: '0 12px 30px rgba(0,0,0,0.2)', margin: 0 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', marginBottom: '16px' }}>
        {weekdays.map((d, index) => (
          <div key={d} style={{ textAlign: 'center', fontSize: '13px', fontWeight: 500, color: '#6EAF85', letterSpacing: '0.05em', textTransform: 'uppercase', padding: '4px 0' }}>
            <span aria-hidden="true">{d}</span><span className="visually-hidden">{weekdayNames[index]}</span>
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="calendar-days" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '8px' }}>
      {blanks.map((_, i) => <div key={`b-${i}`} />)}
      {days.map(d => {
        const future = isFuture(currentYear, currentMonth, d)
        const todayDay = isToday(currentYear, currentMonth, d)
        const hasEntry = !!entries[entryKey(currentYear, currentMonth, d)]
        const isSelected = selectedDay === d

        let bg = 'transparent'
        let color = '#A8A29E'
        let cursor = 'pointer'
        let fontWeight = 400

        if (todayDay) { bg = isSelected ? '#3A6B4D' : '#4D7C5F'; color = '#fff'; fontWeight = 500 }
        else if (future) { color = '#6B6560'; cursor = 'not-allowed' }
        else if (isSelected) { bg = '#1E3328'; color = '#F5F0E8' }

        return (
          <div key={d} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2px' }}>
            <button
              type="button"
              disabled={future || entriesStatus !== 'loaded'}
              aria-current={todayDay ? 'date' : undefined}
              aria-pressed={isSelected}
              aria-label={`${monthNames[currentMonth]} ${d}, ${currentYear}${todayDay ? ', today' : ''}${entriesStatus === 'loaded' ? (hasEntry ? ', entry saved' : ', no entry') : ', entries unavailable'}${future ? ', future date' : ''}`}
              className={`day-cell-button ${isPast(currentYear, currentMonth, d) ? 'past-day' : ''} ${todayDay ? 'today-day' : ''}`}
              onClick={() => {
  if (future || entriesStatus !== 'loaded') return
  if (isSelected) { setSelectedDay(null); setPanelOpen(false); return }
  setSelectedDay(d)
  setPanelOpen(true)
  const existingEntry = entries[entryKey(currentYear, currentMonth, d)]
  const content = existingEntry?.content || ''
  if (editor) editor.commands.setContent(content)
  setSaveFeedback({ status: 'idle', message: '' })
}}
              style={{ position: 'relative', width: '52px', height: '52px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', padding: 0, fontFamily: 'inherit', borderRadius: todayDay ? '50%' : '10px', background: bg, color, cursor, fontWeight, fontSize: '16px', boxShadow: isSelected ? 'inset 0 0 0 2px #A7D9B7' : undefined }}
            >
              {d}
              {hasEntry && (
                <span aria-hidden="true" style={{ position: 'absolute', bottom: '5px', left: '50%', transform: 'translateX(-50%)', width: '7px', height: '7px', borderRadius: '50%', background: todayDay ? '#fff' : '#8BD3A2' }} />
              )}
            </button>
          </div>
        )
      })}
    </div>
      <div className="calendar-legend" aria-label="Calendar legend">
        <span className="calendar-legend-item"><span className="calendar-legend-today" aria-hidden="true" /> Today</span>
        <span className="calendar-legend-item"><span className="calendar-legend-entry" aria-hidden="true" /> Entry saved</span>
        <span className="calendar-legend-item"><span className="calendar-legend-selected" aria-hidden="true" /> Selected</span>
      </div>
  </div>

{/* Quote and Clock */}
<div className="calendar-overview" style={{ display: 'flex', alignItems: 'stretch', justifyContent: 'space-between', marginTop: '20px', gap: '12px' }}>
  {/* Quote left */}
  {quote && (
    <div className="calendar-quote" style={{ flex: 1, borderRadius: '14px', background: '#252220', borderLeft: '2px solid #4D7C5F', textAlign: 'left', padding: '16px 18px' }}>
      <p style={{ fontFamily: 'Lora, serif', fontStyle: 'italic', fontSize: '13px', color: '#B8B2AC', lineHeight: 1.6, margin: 0 }}>
        "{quote}"
      </p>
      <p style={{ fontSize: '12px', color: '#A8A29E', margin: '6px 0 0', letterSpacing: '0.04em' }}>
        — {quoteAuthor}
      </p>
    </div>
  )}

  {/* Clock right */}
  <div className="calendar-clock" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', background: '#252220', borderRadius: '14px', padding: '14px 18px', flexShrink: 0 }}>
    <span style={{ color: '#A8A29E', fontSize: '10px', letterSpacing: '0.1em' }}>LOCAL TIME</span>
    <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
      <span className="clock-digit">{String(hours).padStart(2, '0')}</span>
      <span className="clock-separator">:</span>
      <span className="clock-digit">{minutes}</span>
      <span className="clock-separator">:</span>
      <span className="clock-digit">{seconds}</span>
      <span className="clock-ampm">{ampm}</span>
    </div>
  </div>
</div>

</main>
  {/* Popup card */}
  {panelOpen && <div className="entry-overlay" onClick={() => { if (!savingRef.current) { setSelectedDay(null); setPanelOpen(false) } }}>
    <div ref={dialogRef} className="entry-dialog" role="dialog" aria-modal="true" aria-labelledby="entry-heading" aria-describedby="entry-date" onClick={e => e.stopPropagation()}>
      <button
        ref={closeButtonRef}
        type="button"
        className="entry-close"
        aria-label="Close entry"
        disabled={saveFeedback.status === 'saving'}
        onClick={() => { if (!savingRef.current) { setSelectedDay(null); setPanelOpen(false) } }}
      ><span aria-hidden="true">×</span></button>

      {/* Date label */}
      <div id="entry-date" style={{ fontSize: '13px', fontWeight: 500, color: '#8BC99E', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px', paddingRight: '48px' }}>
        {selectedDay && (() => {
          const d = new Date(currentYear, currentMonth, selectedDay)
          const dayNames = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
          const monthNames2 = ['January','February','March','April','May','June','July','August','September','October','November','December']
          return `${dayNames[d.getDay()]}, ${monthNames2[currentMonth]} ${selectedDay}`
        })()}
      </div>

      {/* Panel heading */}
      <h2 id="entry-heading" style={{ fontFamily: 'Lora, serif', fontSize: '21px', fontStyle: 'italic', fontWeight: 500, color: '#F5F0E8', margin: '0 48px 16px 0' }}>
        {selectedDay && isPast(currentYear, currentMonth, selectedDay) ? 'What got done' : 'What did you complete today?'}
      </h2>

      {selectedDay && isPast(currentYear, currentMonth, selectedDay) && (
        <p className="entry-readonly">Past entries are read-only.</p>
      )}

      {/* Toolbar - hidden for past dates */}
      {!(selectedDay && isPast(currentYear, currentMonth, selectedDay)) && (
        <div className="entry-toolbar" role="group" aria-label="Text formatting">
          {[
            { label: 'B', name: 'Bold', action: () => editor.chain().focus().toggleBold().run(), active: editor?.isActive('bold') },
            { label: 'H1', name: 'Heading 1', action: () => editor.chain().focus().toggleHeading({ level: 1 }).run(), active: editor?.isActive('heading', { level: 1 }) },
            { label: 'H2', name: 'Heading 2', action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), active: editor?.isActive('heading', { level: 2 }) },
            { label: '•', name: 'Bulleted list', action: () => editor.chain().focus().toggleBulletList().run(), active: editor?.isActive('bulletList') },
            { label: '1.', name: 'Numbered list', action: () => editor.chain().focus().toggleOrderedList().run(), active: editor?.isActive('orderedList') },
          ].map(btn => (
            <button
              key={btn.label}
              type="button"
              className="entry-format"
              aria-label={btn.name}
              title={btn.name}
              aria-pressed={Boolean(btn.active)}
              disabled={!editor}
              onClick={btn.action}
            >
              {btn.label}
            </button>
          ))}
        </div>
      )}

      {/* TipTap Editor */}
      <div className="entry-editor">
        <EditorContent editor={editor} />
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', marginTop: '20px', paddingTop: '16px', borderTop: '0.5px solid #3D3530' }}>
        {selectedDay && isPast(currentYear, currentMonth, selectedDay) ? (
          <span style={{ fontSize: '13px', color: '#B4D9C0' }}>Read-only entry</span>
        ) : (
          <>
            <button
              type="button"
              className="save-button"
              disabled={!editor || saveFeedback.status === 'saving'}
              onClick={saveEntry}
              style={{ fontSize: '13px', fontWeight: 500, background: '#4D7C5F', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '10px', cursor: saveFeedback.status === 'saving' ? 'not-allowed' : 'pointer' }}
            >
              {saveFeedback.status === 'saving' ? 'Saving…' : entries[entryKey(currentYear, currentMonth, selectedDay)]?.id ? 'Update' : 'Save'}
            </button>
            <span role="status" aria-live="polite" style={{ flex: '1 1 180px', fontSize: '13px', lineHeight: 1.5, color: saveFeedback.status === 'error' ? '#FFB4AB' : '#B4D9C0' }}>
              {saveFeedback.message}
            </span>
          </>
        )}
      </div>
    </div>
  </div>}
</div>

    </div>
    </div>
  )
}

export default Calendar
