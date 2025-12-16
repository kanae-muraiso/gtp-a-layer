// src/app/auth/reset/page.tsx

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supaBrowser } from '@/lib/supa-browser'

export default function ResetPasswordPage() {
  const router = useRouter()
  const supa = supaBrowser()

  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    setError(null)
    setInfo(null)

    if (!password) {
      setError('新しいパスワードを入力してください。')
      return
    }
    if (password !== passwordConfirm) {
      setError('パスワードが一致しません。')
      return
    }

    setLoading(true)
    const { error } = await supa.auth.updateUser({ password })
    setLoading(false)

    if (error) {
      setError(error.message)
      return
    }

    setInfo('パスワードを更新しました。マイページへ移動します。')
    setTimeout(() => {
      router.push('/start')
    }, 1500)
  }

  return (
    <main className="min-h-screen grid place-items-center p-6">
      <div className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">パスワード再設定</h1>
        <p className="text-sm opacity-70">
          メールに記載されたリンクからこのページを開いてください。
        </p>

        <input
          className="w-full border rounded p-2"
          placeholder="新しいパスワード"
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
        />
        <input
          className="w-full border rounded p-2"
          placeholder="新しいパスワード（確認）"
          type="password"
          value={passwordConfirm}
          onChange={e => setPasswordConfirm(e.target.value)}
        />

        {error && (
          <div className="text-red-600 text-sm">
            {error}
          </div>
        )}
        {info && (
          <div className="text-green-700 text-sm">
            {info}
          </div>
        )}

        <button
          onClick={submit}
          disabled={loading}
          className="w-full px-4 py-2 rounded bg-black text-white disabled:opacity-60"
        >
          {loading ? '更新中…' : 'パスワードを更新する'}
        </button>
      </div>
    </main>
  )
}
