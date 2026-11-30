import TabsLayout from '../../components/TabsLayout/TabsLayout.jsx'
import { useAuth } from '../../context/useAuth.js'

const TABS = [
  { to: 'schedule', label: 'My Lessons' },
  { to: 'grades', label: 'My Grades' },
  { to: 'attendance', label: 'My Attendance' },
]

// The student's area: what the note says a student can see -
// lessons (שיעורים), grades (ציונים) and attendance (נוכחות)
function StudentLayout() {
  const { user } = useAuth()
  return <TabsLayout title="My Studies" subtitle={`Hi ${user.name}, here is your overview.`} tabs={TABS} />
}

export default StudentLayout
