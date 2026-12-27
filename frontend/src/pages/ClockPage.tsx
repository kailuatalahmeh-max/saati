import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { WorkSession } from '../api/sessions'
import {
  formatDate,
  formatDuration,
  formatTime,
  fromZonedInput,
  toZonedInput,
} from '../lib/time'
import { useSessions } from '../store/sessions'
import './ClockPage.css'

function useNow(offset: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  return now + offset
}

const duration = (session: WorkSession, now: number) =>
  Math.max(
    0,
    (session.clockOut ? Date.parse(session.clockOut) : now) -
      Date.parse(session.clockIn),
  )

export function ClockPage() {
  const { status, clockOffset, busy, error, load, clockIn, clockOut } =
    useSessions()
  const now = useNow(clockOffset)

  // Reload when the user comes back: the day or the session may have changed.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') void load()
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [load])

  if (!status) {
    return (
      <main className="clock">
        <h1>ساعاتي</h1>
        {error ? (
          <>
            <p className="error" role="alert">
              {error}
            </p>
            <button type="button" className="secondary" onClick={() => void load()}>
              إعادة المحاولة
            </button>
          </>
        ) : (
          <p role="status">جارٍ التحميل…</p>
        )}
      </main>
    )
  }

  const { open, today, timeZone, needsTimeAfter } = status
  const needsTime = needsTimeAfter !== null && now >= Date.parse(needsTimeAfter)
  const total = today.reduce((sum, session) => sum + duration(session, now), 0)

  return (
    <main className="clock">
      <header>
        <h1>ساعاتي</h1>
        <p className="muted">{formatDate(now, timeZone)}</p>
      </header>

      <section className="panel" aria-label="الدوام الحالي">
        {open ? (
          <p>
            دخلت {formatDate(open.clockIn, timeZone)}، الساعة{' '}
            {formatTime(open.clockIn, timeZone)}
          </p>
        ) : (
          <p>لست في الدوام الآن</p>
        )}

        {open && needsTime ? (
          <ForgottenClockOut
            key={open.id}
            session={open}
            timeZone={timeZone}
            now={now}
            busy={busy}
            onSubmit={clockOut}
          />
        ) : (
          <>
            <p className="timer" role="timer">
              {formatDuration(open ? duration(open, now) : 0)}
            </p>
            <button
              type="button"
              className={open ? 'primary out' : 'primary'}
              disabled={busy}
              onClick={() => void (open ? clockOut() : clockIn())}
            >
              {open ? 'تسجيل الخروج' : 'تسجيل الدخول'}
            </button>
          </>
        )}

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </section>

      <section aria-labelledby="today">
        <div className="row">
          <h2 id="today">دوام اليوم</h2>
          {!needsTime && <strong className="digits">{formatDuration(total)}</strong>}
        </div>
        {today.length === 0 ? (
          <p className="muted">لا يوجد دوام مسجّل اليوم.</p>
        ) : (
          <ul>
            {today.map((session) => (
              <li key={session.id} className="row">
                <span>
                  {formatTime(session.clockIn, timeZone)} –{' '}
                  {session.clockOut ? formatTime(session.clockOut, timeZone) : needsTime ? '؟' : 'الآن'}
                  {session.isManual && <span className="muted"> (يدوي)</span>}
                </span>
                <span className="digits">
                  {needsTime && !session.clockOut
                    ? '—'
                    : formatDuration(duration(session, now))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}

interface ForgottenProps {
  session: WorkSession
  timeZone: string
  now: number
  busy: boolean
  onSubmit: (time: Date) => Promise<void>
}

function ForgottenClockOut({ session, timeZone, now, busy, onSubmit }: ForgottenProps) {
  const [value, setValue] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void onSubmit(fromZonedInput(value, timeZone))
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor="clock-out">يبدو أنك نسيت تسجيل الخروج. متى خرجت؟</label>
      <input
        id="clock-out"
        type="datetime-local"
        required
        min={toZonedInput(Date.parse(session.clockIn) + 60_000, timeZone)}
        max={toZonedInput(now, timeZone)}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <button type="submit" className="primary out" disabled={busy}>
        حفظ وقت الخروج
      </button>
    </form>
  )
}
