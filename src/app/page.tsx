// gtp/src/app/page.tsx

import { redirect } from 'next/navigation'
import Link from 'next/link'
import { supaServer } from '@/lib/supa-server'

export default async function Home() {
  const supa = await supaServer()
  const { data: { user } } = await supa.auth.getUser()
  if (user) redirect('/start')

  return (
    <main className="min-h-screen grid place-items-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <h1 className="text-2xl font-bold">アクセス</h1>
        <p className="opacity-70">ログインまたは新規登録を選んでください。</p>
        <div className="flex gap-3">
          <Link href="/auth?mode=signin" className="px-4 py-2 rounded bg-black text-white">ログイン</Link>
          <Link href="/auth?mode=signup" className="px-4 py-2 rounded border">新規登録</Link>
        </div>
      </div>
    </main>
  )
}
