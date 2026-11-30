import { Routes, Route, Navigate } from 'react-router-dom'
import Header from './components/Header/Header.jsx'
import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute.jsx'
import Home from './pages/Home/Home.jsx'
import Login from './pages/Login/Login.jsx'
import Register from './pages/Register/Register.jsx'
import About from './pages/About/About.jsx'
import Contact from './pages/Contact/Contact.jsx'
import NotFound from './pages/NotFound/NotFound.jsx'
import Profile from './pages/Profile/Profile.jsx'
import AdminLayout from './pages/Admin/AdminLayout.jsx'
import Overview from './pages/Admin/Overview/Overview.jsx'
import Registrations from './pages/Admin/Registrations/Registrations.jsx'
import Users from './pages/Admin/Users/Users.jsx'
import Classes from './pages/Admin/Classes/Classes.jsx'
import Leads from './pages/Admin/Leads/Leads.jsx'
import MyClasses from './pages/Lecturer/MyClasses/MyClasses.jsx'
import ClassDetails from './pages/Lecturer/ClassDetails/ClassDetails.jsx'
import ClassReport from './pages/Lecturer/ClassReport/ClassReport.jsx'
import Attendance from './pages/Lecturer/Attendance/Attendance.jsx'
import Grades from './pages/Lecturer/Grades/Grades.jsx'
import StudentLayout from './pages/Student/StudentLayout.jsx'
import Schedule from './pages/Student/Schedule/Schedule.jsx'
import MyGrades from './pages/Student/MyGrades/MyGrades.jsx'
import MyAttendance from './pages/Student/MyAttendance/MyAttendance.jsx'
import './App.css'
import './pages/Pages.css'
import './pages/Dashboard.css'

function App() {
  return (
    <div className="app">
      <Header />
      <main className="content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />

          {/* Any logged-in user */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* Admin only */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="overview" replace />} />
            <Route path="overview" element={<Overview />} />
            <Route path="registrations" element={<Registrations />} />
            <Route path="users" element={<Users />} />
            <Route path="classes" element={<Classes />} />
            <Route path="leads" element={<Leads />} />
          </Route>

          {/* Lecturer only */}
          <Route path="/lecturer" element={<ProtectedRoute roles={['lecturer']} />}>
            <Route index element={<MyClasses />} />
            <Route path="classes/:classId" element={<ClassDetails />} />
            <Route path="classes/:classId/report" element={<ClassReport />} />
            <Route path="lessons/:lessonId/attendance" element={<Attendance />} />
            <Route path="lessons/:lessonId/grades" element={<Grades />} />
          </Route>

          {/* Student only */}
          <Route
            path="/student"
            element={
              <ProtectedRoute roles={['student']}>
                <StudentLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="schedule" replace />} />
            <Route path="schedule" element={<Schedule />} />
            <Route path="grades" element={<MyGrades />} />
            <Route path="attendance" element={<MyAttendance />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
