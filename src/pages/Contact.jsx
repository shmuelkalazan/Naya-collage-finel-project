import { useState } from 'react'

const EMPTY_FORM = { name: '', email: '', message: '' }

function Contact() {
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

  return (
    <section className="page">
      <h1 className="page__title">Contact Us</h1>
      <p className="page__lead">
        Have a question? Send us a message and we&apos;ll get back to you.
      </p>

      <div className="contact">
        <div className="card contact__info">
          <h3>Get in touch</h3>
          {/* TODO: replace with the college's real details */}
          <p><strong>Phone:</strong> 03-000-0000</p>
          <p><strong>Email:</strong> info@example.com</p>
          <p><strong>Address:</strong> Tel Aviv, Israel</p>
          <p><strong>Hours:</strong> Sun-Thu, 9:00-18:00</p>
        </div>

        <form className="form-card" onSubmit={handleSubmit} noValidate>
          <label className="field">
            <span>Name</span>
            <input type="text" name="name" value={form.name} onChange={handleChange} />
          </label>

          <label className="field">
            <span>Email</span>
            <input type="email" name="email" value={form.email} onChange={handleChange} />
          </label>

          <label className="field">
            <span>Message</span>
            <textarea name="message" rows="5" value={form.message} onChange={handleChange} />
          </label>

          {error && <p className="form-error">{error}</p>}
          {sent && <p className="form-success">Thanks! Your message was received.</p>}

          <button type="submit" className="btn btn--primary btn--block">
            Send message
          </button>
        </form>
      </div>
    </section>
  )
}

export default Contact
