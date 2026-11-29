// Where each role lands after logging in.
const DASHBOARDS = {
  admin: '/admin',
  lecturer: '/lecturer',
  student: '/student',
}

export function dashboardPath(role) {
  return DASHBOARDS[role] ?? '/'
}
