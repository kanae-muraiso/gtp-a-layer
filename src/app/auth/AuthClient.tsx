'use client'

import { useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supaBrowser } from '@/lib/supa-browser'

export default function AuthClient() {
  const sp = useSearchParams()
  const modeParam = sp.get('mode')
  const mode = modeParam === 'signup' ? 'signup' : 'signin'
  const returnTo = sp.get('returnTo') || '/start'

  const router = useRouter()
  const supa = useMemo(() => supaBrowser(), [])

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  const submit = async () => {
    setError(null)
    setInfo(null)

    const { error } = await (
      mode === 'signup'
        ? supa.auth.signUp({ email, password })
        : supa.auth.signInWithPassword({ email, password })
    )

    if (error) setError(error.message)
    else router.push(returnTo)
  }

  const sendReset = async () => {
    setError(null)
    setInfo(null)

    if (!email) {
      setError('パスワード再設定メールを送るには、メールアドレスを入力してください。')
      return
    }

    const { error } = await supa.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset`,
    })

    if (error) {
      setError(error.message)
    } else {
      setInfo('パスワード再設定用のメールを送信しました。メールボックスをご確認ください。')
    }
  }

  return (
    <main className="min-h-screen grid place-items-center p-6">
      <div className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">
          {mode === 'signup' ? '新規登録' : 'ログイン'}
        </h1>

        <input
          className="w-full border rounded p-2"
          placeholder="メールアドレス"
          value={email}
          onChange={e => setEmail(e.target.value)}
        />

        <input
          className="w-full border rounded p-2"
          placeholder="パスワード"
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
        />

        {error && <div className="text-red-600 text-sm">{error}</div>}
        {info && <div className="text-green-700 text-sm">{info}</div>}

        <button
          onClick={submit}
          className="w-full px-4 py-2 rounded bg-black text-white"
        >
          {mode === 'signup' ? '新規登録' : 'ログイン'}
        </button>

        {mode === 'signin' && (
          <button
            type="button"
            onClick={sendReset}
            className="w-full px-4 py-2 text-sm underline"
          >
            パスワードをお忘れの方はこちら
          </button>
        )}

        <button
          onClick={() => {
            router.replace(
              `/auth?mode=${
                mode === 'signup' ? 'signin' : 'signup'
              }&returnTo=${encodeURIComponent(returnTo)}`
            )
          }}
          className="w-full px-4 py-2 rounded border"
        >
          {mode === 'signup' ? 'ログインへ' : '新規登録へ'}
        </button>
      </div>
    </main>
  )
}
