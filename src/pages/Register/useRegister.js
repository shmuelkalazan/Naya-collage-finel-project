import { useState } from 'react'
import { useAuth } from '../../context/useAuth.js'

const EMPTY_FORM = { name: '', email: '', password: '', confirmPassword: '' }
const MIN_PASSWORD_LENGTH = 8

// Same rules as server/src/models/User.js (the server checks them again)
function validate(form) {
  const name = form.name.trim()
  if (name.length < 2 || name.length > 50) return 'Name must be 2-50 characters.'
  if (!/^\S+@\S+\.\S+$/.test(form.email)) return 'Please enter a valid email.'
  if (form.password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  }
  if (form.password !== form.confirmPassword) return 'Passwords do not match.'
  return ''
}

export function useRegister() {
  const { register } = useAuth()
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  // Message from the server after a successful registration
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSuccess('')

    const validationError = validate(form)
    setError(validationError)
    if (validationError) return

    setSubmitting(true)
    try {
      const message = await register(form.name.trim(), form.email, form.password)
      setSuccess(message)
      setForm(EMPTY_FORM)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return { form, error, success, submitting, handleChange, handleSubmit }
}
