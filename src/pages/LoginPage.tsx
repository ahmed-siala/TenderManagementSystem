import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthLayout } from '../layouts/AuthLayout'
import { isAuthenticated, login } from '../api/authService'
import { ErrorState } from '../components/ErrorState'
import { LogoBlock } from '../components/LogoBlock'

export default function LoginPage() {
  const navigate = useNavigate()

  const [email, setEmail] = useState<string>('')
  const [password, setPassword] = useState<string>('')
  const [rememberMe, setRememberMe] = useState<boolean>(true)
  const [showPassword, setShowPassword] = useState<boolean>(false)

  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isAuthenticated()) navigate('/', { replace: true })
  }, [navigate])

  const forgotPasswordText = useMemo(() => 'Forgot Password', [])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await login(email.trim(), password, rememberMe)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <div className="flex min-h-screen flex-col md:flex-row bg-[#f8fafc]">
        <section className="relative hidden flex-1 overflow-hidden md:flex">
          <div className="absolute inset-0 bg-gradient-to-br from-[#eff6ff] via-white to-[#fff7ed]" />

          <div className="absolute left-[-80px] top-[-80px] h-72 w-72 rounded-full bg-blue-200/40 blur-3xl" />
          <div className="absolute bottom-[-100px] right-[-100px] h-80 w-80 rounded-full bg-orange-200/40 blur-3xl" />

          <div className="relative z-10 flex w-full flex-col justify-between p-12">
            <div>
              <LogoBlock />
            </div>

            <div className="mx-auto flex w-full max-w-xl items-center justify-center">
              <img
                src="/worker.png"
                alt="Worker"
                className="max-h-[520px] w-full object-contain drop-shadow-[0_30px_60px_rgba(15,23,42,0.12)]"
              />
            </div>

            <div className="max-w-md">
              <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
                Smart Tender Management
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Manage opportunities, procurement, projects, execution, and invoices
                from one clean professional workspace.
              </p>

              <div className="mt-6 grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-white/70 bg-white/80 p-4 shadow-sm">
                  <p className="text-xs text-slate-500">Workflow</p>
                  <p className="mt-2 text-lg font-semibold text-slate-900">9 Steps</p>
                </div>
                <div className="rounded-2xl border border-white/70 bg-white/80 p-4 shadow-sm">
                  <p className="text-xs text-slate-500">Roles</p>
                  <p className="mt-2 text-lg font-semibold text-slate-900">Multi-user</p>
                </div>
                <div className="rounded-2xl border border-white/70 bg-white/80 p-4 shadow-sm">
                  <p className="text-xs text-slate-500">Tracking</p>
                  <p className="mt-2 text-lg font-semibold text-slate-900">Live</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="flex flex-1 items-center justify-center bg-[#f8fafc] p-6 md:p-10">
          <form
            onSubmit={onSubmit}
            className="w-full max-w-md rounded-[32px] border border-[#e7ebf3] bg-white p-8 shadow-[0_30px_80px_rgba(15,23,42,0.08)]"
          >
            <div className="mb-6 flex justify-center md:hidden">
              <LogoBlock />
            </div>

            <div className="mb-8">
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
                Welcome back
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Sign in to access your workspace dashboard.
              </p>
            </div>

            {error ? <ErrorState message={error} /> : null}

            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-slate-600">
                Email
              </label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                required
                className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-400"
                placeholder="name@company.com"
              />
            </div>

            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-slate-600">
                Password
              </label>

              <div className="relative">
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type={showPassword ? 'text' : 'password'}
                  required
                  className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 pr-14 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-400"
                  placeholder="Your password"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-slate-600">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Remember Me
              </label>

              <button
                type="button"
                className="font-medium text-blue-600 transition hover:text-blue-700"
              >
                {forgotPasswordText}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-6 w-full rounded-2xl bg-[#2563eb] py-3 text-sm font-semibold text-white transition hover:bg-[#1d4ed8] disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>

            <div className="mt-8 rounded-2xl bg-[#f8fafc] p-4 text-center">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">
                Platform
              </p>
              <p className="mt-2 text-sm font-medium text-slate-700">
                Integrated Project & Tender Management Platform
              </p>
            </div>
          </form>
        </section>
      </div>
    </AuthLayout>
  )
}