import { useState, type FormEvent } from 'react'
import { Flame, Loader2 } from 'lucide-react'
import { authClient } from '@/lib/auth'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function AuthGate() {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (busy) return

    const cleanEmail = email.trim().toLowerCase()
    if (!EMAIL_RE.test(cleanEmail)) {
      setError('Enter a valid email address')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    setError(null)
    setBusy(true)
    try {
      if (mode === 'sign-up') {
        await authClient.auth.signUp({ email: cleanEmail, password, name: name.trim() || undefined })
      } else {
        await authClient.auth.signIn({ email: cleanEmail, password })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong — try again')
      setBusy(false)
    }
  }

  function switchMode(next: 'sign-in' | 'sign-up') {
    setMode(next)
    setError(null)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-8">
      <div className="flex w-full max-w-sm flex-col gap-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Flame className="size-6" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold leading-tight tracking-tight">AaharaGuide</h1>
            <p className="text-xs text-muted-foreground">Track your tiffin simply. Fuel your training daily.</p>
          </div>
        </div>

        <Card>
          <CardHeader className="p-4 pb-2 sm:p-6 sm:pb-3">
            <CardTitle className="text-base sm:text-lg">
              {mode === 'sign-up' ? 'Create your account' : 'Sign in'}
            </CardTitle>
            <CardDescription>
              Your days, streak and weight sync to your account — sign in on any device.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-2 sm:p-6 sm:pt-2">
            <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
              {mode === 'sign-up' && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="auth-name">Name (optional)</Label>
                  <Input
                    id="auth-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    autoComplete="name"
                  />
                </div>
              )}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="auth-email">Email</Label>
                <Input
                  id="auth-email"
                  type="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="auth-password">Password</Label>
                <Input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
                  required
                />
              </div>

              {error && (
                <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={busy}>
                {busy && <Loader2 className="size-4 animate-spin" />}
                {mode === 'sign-up' ? 'Create account' : 'Sign in'}
              </Button>
            </form>

            <p className="mt-3 flex flex-wrap items-center justify-center gap-x-1 text-center text-xs text-muted-foreground">
              {mode === 'sign-up' ? 'Already have an account?' : 'New here?'}{' '}
              <button
                type="button"
                className="inline-flex min-h-11 items-center px-2 font-semibold text-primary underline-offset-4 hover:underline"
                onClick={() => switchMode(mode === 'sign-up' ? 'sign-in' : 'sign-up')}
              >
                {mode === 'sign-up' ? 'Sign in' : 'Create an account'}
              </button>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
