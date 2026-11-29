import { Routes, Route, Navigate } from 'react-router-dom'
import Header from './components/Header/Header.jsx'
import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute.jsx'
import Home from './pages/Home/Home.jsx'
import Login from './pages/Login/Login.jsx'
import Register from './pages/Register/Register.jsx'
import About from './pages/About/About.jsx'
import Contact from './pages/Contact/Contact.jsx'
import NotFound from './pages/NotFound/NotFound.jsx'
import AdminLayout from './pages/Admin/AdminLayout.jsx'
import Registrations from './pages/Admin/Registrations/Registrations.jsx'
import Users from './pages/Admin/Users/Users.jsx'
import Classes from './pages/Admin/Classes/Classes.jsx'
import Leads from './pages/Admin/Leads/Leads.jsx'
import './App.css'
import './pages/Pages.css'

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

          {/* Admin only */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="registrations" replace />} />
            <Route path="registrations" element={<Registrations />} />
            <Route path="users" element={<Users />} />
            <Route path="classes" element={<Classes />} />
            <Route path="leads" element={<Leads />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
