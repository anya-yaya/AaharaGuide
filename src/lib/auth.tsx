import { useEffect, useState } from 'react'
import { HttpClient, ShogoAuth, getDefaultStorageAdapter } from '@shogo-ai/sdk'

const http = new HttpClient({
  baseUrl: typeof window !== 'undefined' ? window.location.origin : '',
  authPath: '/api/auth',
})

const auth = new ShogoAuth(http, getDefaultStorageAdapter(), { mode: 'headless', authPath: '/api/auth' })

export const authClient = { auth }

export interface AuthUser {
  id: string
  email: string
  name?: string
}

export interface AuthSnapshot {
  user: AuthUser | null
  isLoading: boolean
  isAuthenticated: boolean
}

export function useAuth(): AuthSnapshot {
  const [state, setState] = useState<AuthSnapshot>(() => {
    const s = auth.getState()
    return { user: s.user as AuthUser | null, isLoading: s.isLoading, isAuthenticated: s.isAuthenticated }
  })
  // ShogoAuth also flips isLoading while a sign-in / sign-up request is in flight.
  // Only the initial hydration from storage should replace the UI with a loading screen —
  // otherwise the form unmounts mid-request and its error message is lost.
  const [hydrated, setHydrated] = useState(() => !auth.getState().isLoading)

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((s) => {
      setState({ user: s.user as AuthUser | null, isLoading: s.isLoading, isAuthenticated: s.isAuthenticated })
      if (!s.isLoading) setHydrated(true)
    })
    return unsubscribe
  }, [])

  return { ...state, isLoading: !hydrated }
}

export async function signOut() {
  const token = auth.getToken()
  if (token) {
    await fetch(`/api/auth/sign-out?token=${encodeURIComponent(token)}`, { method: 'POST' }).catch(() => {})
  }
  await auth.signOut()
}
