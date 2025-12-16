// src/app/(components)/SignOutBtn.tsx

'use client'
import { supaBrowser } from '@/lib/supa-browser'
export default function SignOutBtn() {
  const supa = supaBrowser()
  return (
    <button className="text-sm opacity-70 hover:opacity-100"
      onClick={async()=>{ await supa.auth.signOut(); location.href='/' }}>
      ログアウト
    </button>
  )
}
