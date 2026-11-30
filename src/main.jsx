import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import App from './App.jsx'
import './index.css'

// A "data router" (instead of <BrowserRouter>) so pages can ask before the user leaves
// with unsaved changes (useBlocker). Every URL goes to <App />, whose <Routes> decide
// what to show, so the routes themselves are still all listed in App.jsx.
const router = createBrowserRouter([{ path: '*', element: <App /> }])

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </StrictMode>,
)
