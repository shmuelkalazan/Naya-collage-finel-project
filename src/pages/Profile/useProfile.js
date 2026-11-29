import { useState } from 'react'
import { api } from '../../api/client.js'
import { useAuth } from '../../context/useAuth.js'
import { useAction } from '../../hooks/useAction.js'
import { nameError, newPasswordError } from '../../utils/validation.js'

const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', confirmPassword: '' }

// One form's state: what was typed, a message from the browser-side check, and success
function useForm(initial) {
  const [values, setValues] = useState(initial)
  const [checkError, setCheckError] = useState('')
  const [success, setSuccess] = useState('')

  function handleChange(e) {
    setValues({ ...values, [e.target.name]: e.target.value })
    setSuccess('')
  }

  return { values, setValues, checkError, setCheckError, success, setSuccess, handleChange }
}

export function useProfile() {
  const { user, updateUser } = useAuth()

  // --- My details (only the name can be changed) ---
  const details = useForm({ name: user.name })
  const detailsAction = useAction()

  async function saveDetails(e) {
    e.preventDefault()
    details.setSuccess('')
    const error = nameError(details.values.name)
    details.setCheckError(error)
    if (error) return

    const ok = await detailsAction.run(async () => {
      const data = await api('/auth/me', { method: 'PATCH', body: { name: details.values.name.trim() } })
      updateUser(data.user)
    })
    if (ok) details.setSuccess('Your details were saved.')
  }

  // --- Change password ---
  const passwords = useForm(EMPTY_PASSWORDS)
  const passwordAction = useAction()

  async function changePassword(e) {
    e.preventDefault()
    passwords.setSuccess('')
    const { currentPassword, newPassword, confirmPassword } = passwords.values
    const error = currentPassword
      ? newPasswordError(newPassword, confirmPassword)
      : 'Please enter your current password.'
    passwords.setCheckError(error)
    if (error) return

    const ok = await passwordAction.run(() =>
      api('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } })
    )
    if (ok) {
      passwords.setValues(EMPTY_PASSWORDS)
      passwords.setSuccess('Your password was changed. Any other device you were logged in on was logged out.')
    }
  }

  return {
    user,
    details: {
      values: details.values,
      handleChange: details.handleChange,
      handleSubmit: saveDetails,
      error: details.checkError || detailsAction.error,
      success: details.success,
      busy: detailsAction.busy,
    },
    passwords: {
      values: passwords.values,
      handleChange: passwords.handleChange,
      handleSubmit: changePassword,
      error: passwords.checkError || passwordAction.error,
      success: passwords.success,
      busy: passwordAction.busy,
    },
  }
}
