import { useState, useEffect } from 'react'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'

export default function App() {
  const [auth, setAuth] = useState(false)

  useEffect(() => {
    setAuth(sessionStorage.getItem('auth') === '1')
  }, [])

  function handleLogin() {
    sessionStorage.setItem('auth', '1')
    setAuth(true)
  }

  function handleLogout() {
    sessionStorage.removeItem('auth')
    setAuth(false)
  }

  return auth
    ? <Dashboard onLogout={handleLogout} />
    : <Login onLogin={handleLogin} />
}
