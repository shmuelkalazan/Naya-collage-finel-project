// A timestamp from the server -> "29/11/2026"
// "2026-11-29T10:15:00.000Z" -> "29/11/2026"
export function formatDate(value) {
  return new Date(value).toLocaleDateString('en-GB')
}

// A lesson date (plain "YYYY-MM-DD" text) -> "29/11/2026"
// Done by hand so the day never shifts because of time zones.
export function formatDay(day) {
  const [year, month, date] = day.split('-')
  return `${date}/${month}/${year}`
}

// "Sun", "Mon"... for a lesson date
export function weekday(day) {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date).toLocaleDateString('en-GB', { weekday: 'short' })
}

// Today's date as "YYYY-MM-DD" in the user's own time zone
export function today() {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export const LESSON_TYPE_LABELS = { lesson: 'Lesson', exam: 'Exam' }

export const ATTENDANCE_LABELS = { present: 'Present', late: 'Late', absent: 'Absent' }
