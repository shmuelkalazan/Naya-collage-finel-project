import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth.js'
import { dashboardPath } from '../../utils/roles.js'

export function useLogin() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!form.email || !form.password) {
      setError('Please enter your email and password.')
      return
    }

    setSubmitting(true)
    try {
      const user = await login(form.email, form.password)
      // Go back to the page that asked for a login, or to the user's dashboard
      navigate(location.state?.from || dashboardPath(user.role), { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  // Sent here by ProtectedRoute: not logged in, or the session just ended
  const redirected = Boolean(location.state?.from)

  return { form, error, submitting, redirected, handleChange, handleSubmit }
}
