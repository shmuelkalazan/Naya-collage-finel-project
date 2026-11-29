// Where each role lands after logging in.
const DASHBOARDS = {
  admin: '/admin',
  lecturer: '/lecturer',
  student: '/student',
}

export function dashboardPath(role) {
  return DASHBOARDS[role] ?? '/'
}

export const ROLE_LABELS = {
  admin: 'Admin',
  lecturer: 'Lecturer',
  student: 'Student',
}
