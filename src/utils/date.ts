import { format, parseISO } from 'date-fns'

const kolkataDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function todayInKolkata(now: Date = new Date()): string {
  return kolkataDate.format(now)
}

export function formatDate(date: string): string {
  return format(parseISO(date), 'EEE, d MMM yyyy')
}
