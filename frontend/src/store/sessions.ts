import { create } from 'zustand'
import { errorCode } from '../api/client'
import * as sessionsApi from '../api/sessions'
import type { SessionStatus } from '../api/sessions'

const messages: Record<string, string> = {
  ALREADY_CLOCKED_IN: 'سبق أن سجّلت الدخول.',
  CLOCK_OUT_TIME_REQUIRED: 'مضى وقت طويل على دخولك. أدخل وقت الخروج.',
  INVALID_CLOCK_OUT_TIME: 'يجب أن يكون وقت الخروج بعد الدخول وألا يكون في المستقبل.',
}
const fallback = 'تعذّر الاتصال بالخادم. حاول مرة أخرى.'

interface SessionsState {
  status: SessionStatus | null
  /** Server clock minus this device's clock, in milliseconds. */
  clockOffset: number
  busy: boolean
  error: string | null
  load: () => Promise<void>
  clockIn: () => Promise<void>
  clockOut: (time?: Date) => Promise<void>
}

export const useSessions = create<SessionsState>()((set, get) => {
  const apply = (status: SessionStatus) =>
    set({
      status,
      clockOffset: Date.parse(status.serverTime) - Date.now(),
      error: null,
    })

  const run = async (request: () => Promise<SessionStatus>) => {
    if (get().busy) return
    set({ busy: true, error: null })
    try {
      apply(await request())
    } catch (error) {
      const code = errorCode(error)
      // The server knows something this page doesn't (another tab, say).
      if (code) await sessionsApi.getStatus().then(apply, () => {})
      set({ error: (code && messages[code]) || fallback })
    } finally {
      set({ busy: false })
    }
  }

  return {
    status: null,
    clockOffset: 0,
    busy: false,
    error: null,
    load: () => run(sessionsApi.getStatus),
    clockIn: () => run(sessionsApi.clockIn),
    clockOut: (time) => run(() => sessionsApi.clockOut(time)),
  }
})
