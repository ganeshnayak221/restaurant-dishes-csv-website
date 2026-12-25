const IST = 'Asia/Kolkata'

/** Minutes since midnight in India Standard Time, so listings agree regardless of server timezone. */
export function istMinutesNow(date: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: IST,
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(date)
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? 0)
  const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? 0)
  return (hour % 24) * 60 + minute
}

export function istClockLabel(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date)
}

function parseClock(value: string): number {
  const [hours, minutes] = value.split(':').map(Number)
  return (hours % 24) * 60 + (minutes || 0)
}

/** Handles overnight windows such as 18:00-02:00. A closing time at or before opening means it wraps midnight. */
export function withinHours(openHours: string, minutes: number): boolean {
  const [startRaw, endRaw] = openHours.split('-')
  if (!startRaw || !endRaw) return false
  const start = parseClock(startRaw)
  const end = parseClock(endRaw)
  if (end === start) return true
  if (end < start) return minutes >= start || minutes < end
  return minutes >= start && minutes < end
}

function clockLabel(minutes: number): string {
  const hours24 = Math.floor(minutes / 60) % 24
  const mins = minutes % 60
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12
  return `${hours12}${mins ? `:${String(mins).padStart(2, '0')}` : ''} ${hours24 < 12 ? 'AM' : 'PM'}`
}

export function formatHours(openHours: string): string {
  const [startRaw, endRaw] = openHours.split('-')
  if (!startRaw || !endRaw) return openHours
  return `${clockLabel(parseClock(startRaw))} – ${clockLabel(parseClock(endRaw))}`
}
