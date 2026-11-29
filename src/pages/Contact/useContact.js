import { useState } from 'react'

const EMPTY_FORM = { name: '', email: '', message: '' }

export function useContact() {
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function handleSubmit(e) {
    e.preventDefault()
    setSent(false)

    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError('Please fill in all fields.')
      return
    }
    setError('')

    // TODO: send to the server, e.g. POST /api/contact
    console.log('Contact message:', form)
    setSent(true)
    setForm(EMPTY_FORM)
  }

  return { form, error, sent, handleChange, handleSubmit }
}
