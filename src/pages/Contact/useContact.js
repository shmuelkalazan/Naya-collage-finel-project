import { useState } from 'react'
import { api } from '../../api/client.js'

const EMPTY_FORM = { name: '', email: '', message: '' }

export function useContact() {
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSent(false)

    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError('Please fill in all fields.')
      return
    }
    setError('')

    // Saved as a lead (מתעניין) - the admin sees it on the Leads page
    setSubmitting(true)
    try {
      await api('/leads', { method: 'POST', body: form })
      setSent(true)
      setForm(EMPTY_FORM)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return { form, error, sent, submitting, handleChange, handleSubmit }
}
