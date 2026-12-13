import { useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState(null)

  useEffect(() => {
    let active = true

    async function restoreSession() {
      try {
        const data = await authService.me()

        if (active) {
          setUser(data.user)
          setAuthError(null)
        }
      } catch (error) {
        if (active) {
          setUser(null)

          if (error.status !== 401) {
            setAuthError(error.message)
          }
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    restoreSession()

    return () => {
      active = false
    }
  }, [])

  async function login(email, password) {
    const data = await authService.login(email, password)

    setUser(data.user)
    setAuthError(null)

    return data.user
  }

  async function register(username, email, password) {
    return authService.register(username, email, password)
  }

  async function logout() {
    try {
      await authService.logout()
    } catch (error) {
      if (error.status !== 401) {
        throw error
      }
    }

    setUser(null)
    setAuthError(null)
  }

  function hasRole(...roles) {
    return Boolean(user && roles.includes(user.role))
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}



