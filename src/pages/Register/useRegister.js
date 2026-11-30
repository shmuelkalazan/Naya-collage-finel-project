import { useState } from 'react'
import { useAuth } from '../../context/useAuth.js'
import { nameError, newPasswordError } from '../../utils/validation.js'

const EMPTY_FORM = { name: '', email: '', password: '', confirmPassword: '' }

function validate(form) {
  if (nameError(form.name)) return nameError(form.name)
  if (!/^\S+@\S+\.\S+$/.test(form.email)) return 'Please enter a valid email.'
  return newPasswordError(form.password, form.confirmPassword)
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
