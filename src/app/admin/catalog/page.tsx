// src/app/admin/catalog/page.tsx

import Link from 'next/link'
import { redirect } from 'next/navigation'
import { supaServer } from '@/lib/supa-server'

// ★ここも同じ管理者メールにしてください
const ADMIN_EMAILS = ['kanae@muraiso.jp']

type CatalogRow = {
  stripe_price_id: string
  product_name: string
  price_name: string
  unit_amount: number
  currency: string
  active: boolean
  metadata: Record<string, any> | null
}

export default async function AdminCatalogPage() {
  const supa = await supaServer()
  const { data: { user } } = await supa.auth.getUser()

  if (!user) {
    redirect('/auth?returnTo=/admin/catalog')
  }

  const email = user.email ?? ''
  const isAdmin = ADMIN_EMAILS.includes(email)

  if (!isAdmin) {
    return (
      <main className="p-6 space-y-4">
        <h1 className="text-2xl font-bold">カタログ一覧</h1>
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
    .from('catalog_prices')
    .select('stripe_price_id, product_name, price_name, unit_amount, currency, metadata, active')
    .order('product_name', { ascending: true }) as unknown as {
      data: CatalogRow[] | null
      error: any
    }

  if (error) {
    return (
      <main className="p-6 space-y-4">
        <h1 className="text-2xl font-bold">カタログ一覧</h1>
        <p className="text-red-600 text-sm">
          読み込みエラー: {error.message}
        </p>
      </main>
    )
  }

  const rows = data ?? []

  return (
    <main className="p-6 space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">カタログ一覧</h1>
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
          href="/admin/catalog/new"
          className="px-3 py-2 rounded bg-black text-white text-sm"
        >
          新しい価格を登録
        </Link>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">価格一覧</h2>

        {rows.length === 0 ? (
          <p className="text-sm opacity-70">
            まだ catalog_prices に価格が登録されていません。
          </p>
        ) : (
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2 pr-2">Product</th>
                <th className="text-left py-2 pr-2">Price 名</th>
                <th className="text-left py-2 pr-2">金額</th>
                <th className="text-left py-2 pr-2">SKU</th>
                <th className="text-left py-2 pr-2">policy</th>
                <th className="text-left py-2 pr-2">有効</th>
                <th className="text-left py-2 pr-2">操作</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const md = (row.metadata ?? {}) as Record<string, any>
                const sku = String(md.sku ?? '')
                const policy = String(md.policy ?? '')
                const duration = md.duration_days

                return (
                  <tr key={row.stripe_price_id} className="border-b align-top">
                    <td className="py-2 pr-2">
                      <div className="font-semibold">
                        {row.product_name || '(no name)'}
                      </div>
                      <div className="text-xs opacity-70 font-mono">
                        {row.stripe_price_id}
                      </div>
                    </td>
                    <td className="py-2 pr-2">
                      {row.price_name}
                    </td>
                    <td className="py-2 pr-2">
                      {row.unit_amount} {row.currency.toUpperCase()}
                      {duration && (
                        <div className="text-xs opacity-70">
                          期間: {duration}日
                        </div>
                      )}
                    </td>
                    <td className="py-2 pr-2 font-mono text-xs">
                      {sku}
                    </td>
                    <td className="py-2 pr-2 text-xs">
                      {policy}
                    </td>
                    <td className="py-2 pr-2">
                      {row.active ? '有効' : '無効'}
                    </td>
                    <td className="py-2 pr-2 space-y-1">
                      {sku && (
                        <div>
                          <Link
                            href={`/admin/products/${encodeURIComponent(sku)}`}
                            className="px-3 py-1 rounded border text-xs inline-block"
                          >
                            商品説明を編集
                          </Link>
                        </div>
                      )}
                      {sku && (
                        <div>
                          <Link
                            href={`/product/${encodeURIComponent(sku)}`}
                            className="px-3 py-1 rounded border text-xs inline-block"
                          >
                            商品ページを見る
                          </Link>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>
    </main>
  )
}
