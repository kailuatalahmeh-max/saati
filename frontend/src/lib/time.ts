const locale = 'ar-u-nu-latn'

export const formatTime = (time: string | number, timeZone: string) =>
  new Intl.DateTimeFormat(locale, {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(time))

export const formatDate = (time: string | number, timeZone: string) =>
  new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(time))

/** 3_725_000 → "1:02:05" */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${Math.floor(total / 3600)}:${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`
}

/** A moment as the "YYYY-MM-DDTHH:mm" that datetime-local inputs use. */
export function toZonedInput(time: number, timeZone: string): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
    .format(time)
    .replace(' ', 'T')
}

/** The reverse: reads the input's value as wall-clock time in timeZone. */
export function fromZonedInput(value: string, timeZone: string): Date {
  const wall = Date.parse(`${value}:00Z`)
  const offsetAt = (time: number) =>
    Date.parse(`${toZonedInput(time, timeZone)}:00Z`) - time
  // The second pass corrects times close to a daylight-saving change.
  const guess = wall - offsetAt(wall)
  return new Date(wall - offsetAt(guess))
}
