// "2026-11-29T10:15:00.000Z" -> "29/11/2026"
export function formatDate(value) {
  return new Date(value).toLocaleDateString('en-GB')
}
