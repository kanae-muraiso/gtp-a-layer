// src/lib/supa-server.ts

import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

/**
 * Next.js 15 + Supabase SSR 用のサーバークライアント。
 *
 * - cookies() は async になったので、必ず await cookies() で取得
 * - Supabase には cookies.getAll / setAll だけ渡す（get/set/remove は禁止）
 *   → これが Next.js / Supabase の公式推奨パターン
 */
export async function supaServer() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    // ANON KEY or PUBLISHABLE KEY を使う
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          // 読み取りは常に OK
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          // Server Action 以外から呼ばれた場合は try/catch で握りつぶす
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          } catch {
            // RSC から呼ばれたときはここに来るが、無視して OK
            // （ミドルウェアでトークンリフレッシュしていれば問題なし）
          }
        },
      },
    }
  )
}
