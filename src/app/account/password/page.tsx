// src/app/account/password/page.tsx

'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supaBrowser } from '@/lib/supa-browser'

export default function AccountPasswordPage() {
  const router = useRouter()
  const supa = supaBrowser()

  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [ready, setReady] = useState(false)

  // 未ログインなら /auth へ飛ばす
  useEffect(() => {
    ;(async () => {
      const { data: { user } } = await supa.auth.getUser()
      if (!user) {
        router.replace('/auth?returnTo=/account/password')
      } else {
        setReady(true)
      }
    })()
  }, [router, supa])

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

    const { error } = await supa.auth.updateUser({ password })
    if (error) {
      setError(error.message)
      return
    }

    setInfo('パスワードを更新しました。')
  }

  if (!ready) return null

  return (
    <main className="min-h-screen grid place-items-center p-6">
      <div className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">パスワード変更</h1>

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
          className="w-full px-4 py-2 rounded bg-black text-white"
        >
          パスワードを更新する
        </button>

        <button
          onClick={() => router.push('/start')}
          className="w-full px-4 py-2 rounded border mt-2"
        >
          マイページに戻る
        </button>
      </div>
    </main>
  )
}
