// Same rules as server/src/models/User.js (the server checks them again)
export const MIN_PASSWORD_LENGTH = 8

// '' when the name is fine, otherwise the message to show
export function nameError(name) {
  const trimmed = name.trim()
  return trimmed.length < 2 || trimmed.length > 50 ? 'Name must be 2-50 characters.' : ''
}

// Checks a new password and its "confirm" copy
export function newPasswordError(password, confirmPassword) {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  }
  if (password !== confirmPassword) return 'Passwords do not match.'
  return ''
}
