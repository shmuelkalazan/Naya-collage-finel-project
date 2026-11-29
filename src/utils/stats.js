// Shared by the lecturer's class report and the admin overview

// Below these the number is shown in red, so the lecturer / admin notices it
export const LOW_ATTENDANCE = 80 // percent
export const PASSING_GRADE = 60

// 92 -> "92%", null (nothing marked yet) -> "-"
export function formatRate(rate) {
  return rate === null ? '-' : `${rate}%`
}

export function formatAverage(average) {
  return average === null ? '-' : String(average)
}

// Red text for a number that needs attention
export function rateClass(rate) {
  return rate !== null && rate < LOW_ATTENDANCE ? 'text-warning' : undefined
}

export function averageClass(average) {
  return average !== null && average < PASSING_GRADE ? 'text-warning' : undefined
}
