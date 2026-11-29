// Class name for a lesson's table row: grey when it's over, crossed out when cancelled.
// (In its own file, not in LessonStatus.jsx: a .jsx file should only export components,
// or Vite's hot reload stops working for it.)
export function lessonRowClass(lesson, isPast) {
  if (lesson.cancelledAt) return 'table__row--muted table__row--cancelled'
  return isPast ? 'table__row--muted' : undefined
}
