// Where each role lands after logging in.
// TODO: add '/student' when the student pages are built.
export function dashboardPath(role) {
  if (role === 'admin') return '/admin'
  if (role === 'lecturer') return '/lecturer'
  return '/'
}
