// gtp/src/app/learn/page.tsx

import { redirect } from "next/navigation"
import Link from "next/link"
import { supaServer } from "@/lib/supa-server"

export default async function LearnPage({
  searchParams,
}: {
  searchParams: Promise<{ sku?: string }>
}) {
  const supa = await supaServer()
  const {
    data: { user },
  } = await supa.auth.getUser()

  if (!user) redirect("/auth?returnTo=/learn")

  const { sku } = await searchParams

  // 自分の権利があるコースのみ閲覧可
  const { data: have } = await supa
    .from("entitlements")
    .select("sku, end_at")
    .eq("user_id", user.id)
    .eq("sku", sku ?? "")
    .limit(1)

  if (!have?.length) {
    return (
      <main className="p-6">
        <p className="opacity-70">このコースの権利がありません。</p>
        <Link href="/start" className="underline">
          /start へ戻る
        </Link>
      </main>
    )
  }

  return (
    <main className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">メニュー：{sku}</h1>
        <Link href="/start" className="underline">
          コース一覧へ戻る
        </Link>
      </div>

      <ul className="list-disc pl-6 space-y-2">
        <li>ステップ1</li>
        <li>ステップ2</li>
        <li className="opacity-50">ステップ3（準備中）</li>
      </ul>
    </main>
  )
}
