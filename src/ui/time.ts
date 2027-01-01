export const DAY = 24 * 3600
export const MAX_BLOCK = 6 * 3600

export function clockParts(seconds: number) {
  const hour = Math.floor(seconds / 3600) % 24
  return {
    hours: hour % 12 || 12,
    minutes: Math.floor(seconds / 60) % 60,
    seconds: seconds % 60,
    period: hour < 12 ? 'AM' as const : 'PM' as const,
  }
}

export function clockSeconds({hours, minutes, seconds, period}: ReturnType<typeof clockParts>) {
  return (hours % 12 + (period === 'PM' ? 12 : 0)) * 3600 + minutes * 60 + seconds
}

export function timeOf(seconds: number) {
  const time = clockParts(seconds)
  const pad = (n: number) => String(n).padStart(2, '0')
  return time.hours + ':' + pad(time.minutes) + (time.seconds ? ':' + pad(time.seconds) : '') + ' ' + time.period
}

export function hms(seconds: number) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(n => String(n).padStart(2, '0')).join(':')
}

export function duration(seconds: number) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor(seconds / 60) % 60
  const s = seconds % 60
  return [h && h + 'h', m && m + 'm', s && s + 's'].filter(Boolean).join(' ') || '0m'
}
