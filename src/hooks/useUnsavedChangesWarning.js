import { useEffect } from 'react'
import { useBlocker } from 'react-router-dom'

const MESSAGE = 'You have unsaved changes. Leave this page and lose them?'

// While `unsaved` is true, ask before the user leaves the page:
// - a link, the back button or the menu inside the app -> our own confirm()
// - closing the tab, reloading or typing another address -> the browser's own question
//   (browsers show their own text there and ignore ours)
export function useUnsavedChangesWarning(unsaved) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      unsaved && currentLocation.pathname !== nextLocation.pathname
  )

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm(MESSAGE)) blocker.proceed()
    else blocker.reset()
  }, [blocker])

  useEffect(() => {
    if (!unsaved) return
    function onBeforeUnload(e) {
      e.preventDefault()
      e.returnValue = '' // still needed by some browsers to show the question
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [unsaved])
}
