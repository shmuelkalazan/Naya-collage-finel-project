// Same rules as server/src/models/User.js (the server checks them again)
export const MIN_PASSWORD_LENGTH = 8
// bcrypt ignores everything after 72 bytes (a Hebrew letter is 2 bytes)
export const MAX_PASSWORD_BYTES = 72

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
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
    return 'Password is too long (at most 72 characters).'
  }
  if (password !== confirmPassword) return 'Passwords do not match.'
  return ''
}
