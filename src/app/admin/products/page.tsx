// src/app/admin/products/page.tsx

import Link from 'next/link'
import { redirect } from 'next/navigation'
import { supaServer } from '@/lib/supa-server'

// ★ここを自分のメールに変更
const ADMIN_EMAILS = ['kanae@muraiso.jp'];

type ProductRow = {
  sku: string
  title: string
  short_description: string
  sort_order: number
  is_public: boolean
}

// Next.js 15 の page.tsx は params が Promise になる場合があるが
// このルートには params がないのでそのままでOK
export default async function AdminProductsPage() {
  const supa = await supaServer()
  const { data: { user } } = await supa.auth.getUser()

  if (!user) {
    redirect('/auth?returnTo=/admin/products')
  }

  const email = user.email ?? ''
  const isAdmin = ADMIN_EMAILS.includes(email)

  if (!isAdmin) {
    return (
      <main className="p-6 space-y-4">
        <h1 className="text-2xl font-bold">商品管理</h1>
        <p className="text-red-600 text-sm">
          このページにアクセスする権限がありません。
        </p>
        <Link
          href="/start"
          className="inline-block mt-2 px-4 py-2 rounded border text-sm"
        >
          マイページへ戻る
        </Link>
      </main>
    )
  }

  const { data, error } = await supa
    .from('product_pages')
    .select('sku, title, short_description, sort_order, is_public')
    .order('sort_order', { ascending: true }) as unknown as {
      data: ProductRow[] | null
      error: any
    }

  if (error) {
    return (
      <main className="p-6 space-y-4">
        <h1 className="text-2xl font-bold">商品管理</h1>
        <p className="text-red-600 text-sm">
          読み込みエラー: {error.message}
        </p>
        <Link
          href="/start"
          className="inline-block mt-2 px-4 py-2 rounded border text-sm"
        >
          マイページへ戻る
        </Link>
      </main>
    )
  }

  const rows = data ?? []

  return (
    <main className="p-6 space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">商品管理</h1>
        <div className="text-sm opacity-70">
          管理者: {email}
        </div>
      </header>

      <div className="flex gap-2">
        <Link
          href="/start"
          className="px-3 py-2 rounded border text-sm"
        >
          マイページへ戻る
        </Link>
        <Link
          href="/admin/products/new"
          className="px-3 py-2 rounded bg-black text-white text-sm"
        >
          新規商品を作成
        </Link>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">商品一覧</h2>

        {rows.length === 0 ? (
          <p className="text-sm opacity-70">
            まだ商品ページが登録されていません。
          </p>
        ) : (
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2 pr-2">並び順</th>
                <th className="text-left py-2 pr-2">SKU</th>
                <th className="text-left py-2 pr-2">タイトル</th>
                <th className="text-left py-2 pr-2">公開</th>
                <th className="text-left py-2 pr-2">操作</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.sku} className="border-b align-top">
                  <td className="py-2 pr-2">{row.sort_order}</td>
                  <td className="py-2 pr-2 font-mono text-xs">
                    {row.sku}
                  </td>
                  <td className="py-2 pr-2">
                    <div className="font-semibold">{row.title}</div>
                    <div className="opacity-70 text-xs line-clamp-2">
                      {row.short_description}
                    </div>
                  </td>
                  <td className="py-2 pr-2">
                    {row.is_public ? '公開' : '非公開'}
                  </td>
                  <td className="py-2 pr-2">
                    <Link
                      href={`/admin/products/${encodeURIComponent(row.sku)}`}
                      className="px-3 py-1 rounded border text-xs"
                    >
                      編集
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  )
}
