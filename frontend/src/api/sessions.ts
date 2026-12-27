import { api } from './client'

export interface WorkSession {
  id: string
  clockIn: string
  clockOut: string | null
  isManual: boolean
}

export interface SessionStatus {
  serverTime: string
  timeZone: string
  open: WorkSession | null
  /** From this moment on, clocking out needs a time from the user. */
  needsTimeAfter: string | null
  today: WorkSession[]
}

export const getStatus = async () =>
  (await api.get<SessionStatus>('/sessions/status')).data

export const clockIn = async () =>
  (await api.post<SessionStatus>('/sessions/clock-in')).data

export const clockOut = async (time?: Date) =>
  (
    await api.post<SessionStatus>('/sessions/clock-out', {
      clockOut: time?.toISOString(),
    })
  ).data
