// Where each role lands after logging in.
// TODO: add '/lecturer' and '/student' when their pages are built.
export function dashboardPath(role) {
  if (role === 'admin') return '/admin'
  return '/'
}
