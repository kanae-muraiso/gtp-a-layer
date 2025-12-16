// src/app/start/page.tsx

import Link from 'next/link'
import { redirect } from 'next/navigation'
import { supaServer } from '@/lib/supa-server'
import Buy from './Buy'
import SignOutBtn from '../(components)/SignOutBtn'

// ゼロ小数通貨
const ZERO_DECIMAL = new Set([
  'bif', 'clp', 'djf', 'gnf', 'jpy', 'kmf', 'krw', 'mga', 'pyg',
  'rwf', 'ugx', 'vnd', 'vuv', 'xaf', 'xof', 'xpf',
])

function formatAmount(unitAmount: number, currency: string) {
  const cur = currency.toLowerCase()
  const major = ZERO_DECIMAL.has(cur) ? unitAmount : unitAmount / 100
  const opts: Intl.NumberFormatOptions =
    ZERO_DECIMAL.has(cur)
      ? { maximumFractionDigits: 0 }
      : { minimumFractionDigits: 2, maximumFractionDigits: 2 }

  return new Intl.NumberFormat(undefined, opts).format(major)
}

export const dynamic = 'force-dynamic'

type PriceRow = {
  stripe_price_id: string
  product_name: string
  price_name: string
  unit_amount: number
  currency: string
  active: boolean
  metadata: Record<string, any> | null
}

type EntitlementRow = {
  sku: string
  start_at: string
  end_at: string
}

type ProductPageRow = {
  sku: string
  title: string
  short_description: string
  is_public: boolean
  entry_path: string | null
}

export default async function StartPage() {
  const supa = await supaServer()
  const { data: { user } } = await supa.auth.getUser()
  if (!user) redirect('/auth?returnTo=/start')

  // 購入済み
  const { data: owned, error: ownedErr } = await supa
    .from('entitlements')
    .select('sku, start_at, end_at')
    .order('end_at', { ascending: false }) as unknown as {
      data: EntitlementRow[] | null
      error: any
    }

  if (ownedErr) {
    return (
      <main className="p-6">
        <h1 className="text-xl font-semibold">マイページ</h1>
        <p className="mt-4 text-red-600">
          エンタイトルメント取得エラー：{ownedErr.message}
        </p>
      </main>
    )
  }

  const ownedSkus = new Set((owned ?? []).map(o => o.sku))

  // 価格カタログ
  const { data: prices, error: priceErr } = await supa
    .from('catalog_prices')
    .select('stripe_price_id, product_name, price_name, unit_amount, currency, metadata, active')
    .eq('active', true)
    .order('unit_amount', { ascending: true }) as unknown as {
      data: PriceRow[] | null
      error: any
    }

  if (priceErr) {
    return (
      <main className="p-6">
        <h1 className="text-xl font-semibold">マイページ</h1>
        <p className="mt-4 text-red-600">
          価格取得エラー：{priceErr.message}
        </p>
      </main>
    )
  }

  // 商品説明
  const { data: productPages, error: ppErr } = await supa
    .from('product_pages')
    .select('sku, title, short_description, is_public, entry_path')
    .eq('is_public', true)
    .order('sort_order', { ascending: true }) as unknown as {
      data: ProductPageRow[] | null
      error: any
    }

  if (ppErr) {
    return (
      <main className="p-6">
        <h1 className="text-xl font-semibold">マイページ</h1>
        <p className="mt-4 text-red-600">
          商品説明取得エラー：{ppErr.message}
        </p>
      </main>
    )
  }

  const productMap = new Map(
    (productPages ?? []).map(p => [p.sku, p])
  )

  return (
    <main className="p-6 space-y-8">
      {/* ヘッダー */}
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">マイページ</h1>
        <div className="flex items-center gap-3 text-sm">
          <span className="opacity-70">{user.email}</span>
          <SignOutBtn />
        </div>
      </header>

      {/* 購入済みプロダクト */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">購入済みプロダクト</h2>
        {(owned && owned.length) ? (
          <div className="grid gap-3 md:grid-cols-3">
            {owned!.map(o => {
              const page = productMap.get(o.sku)
              const entryPath =
                page?.entry_path ||
                `/learn?sku=${encodeURIComponent(o.sku)}`
              const title = page?.title ?? o.sku

              return (
                <div
                  key={`${o.sku}-${o.start_at}`}
                  className="border rounded p-4"
                >
                  <div className="font-semibold">{title}</div>
                  <div className="text-xs opacity-70 font-mono">
                    SKU: {o.sku}
                  </div>
                  <div className="text-sm opacity-70 mt-1">
                    有効期限:{' '}
                    {new Date(o.end_at).toLocaleDateString()}
                  </div>
                  <Link
                    href={entryPath}
                    className="inline-block mt-3 px-3 py-2 rounded bg-black text-white text-sm"
                  >
                    メニューへ
                  </Link>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="opacity-70">
            まだ購入済みのプロダクトはありません。
          </p>
        )}
      </section>

      {/* 下部ボタン */}
      <div className="flex flex-col gap-2 md:flex-row">
        <Link
          href="#catalog"
          className="inline-block px-4 py-2 rounded border text-center"
        >
          商品リストと購入へ
        </Link>
        <Link
          href="/account/password"
          className="inline-block px-4 py-2 rounded border text-center"
        >
          パスワードを変更する
        </Link>
      </div>

      {/* 商品リスト＋購入 */}
      <section id="catalog" className="space-y-3">
        <h2 className="text-xl font-semibold">商品リストと購入</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {(prices ?? []).map((p) => {
            const md = (p.metadata ?? {}) as Record<string, any>
            const sku = String(md.sku ?? '')
            const policy = String(md.policy ?? 'renew')
            const isOwned = sku ? ownedSkus.has(sku) : false
            const shouldHideBuy =
              (policy === 'single' && isOwned) ||
              (policy === 'renew' && isOwned)

            const productInfo = sku ? productMap.get(sku) : undefined
            const entryPath =
              productInfo?.entry_path ||
              (sku ? `/learn?sku=${encodeURIComponent(sku)}` : '#')

            return (
              <div
                key={p.stripe_price_id}
                className="border p-4 rounded flex flex-col"
              >
                <div className="font-semibold">
                  {productInfo?.title ?? p.product_name}
                </div>
                <div className="opacity-70">
                  {p.price_name}
                </div>
                <div className="mt-2 text-sm">
                  {productInfo?.short_description ?? '商品の説明は準備中です。'}
                </div>

                <div className="text-xl mt-3">
                  {formatAmount(p.unit_amount, p.currency)}{' '}
                  {p.currency.toUpperCase()}
                </div>

                <div className="mt-3 flex flex-wrap gap-2 items-center">
                  {!sku && (
                    <div className="text-sm text-red-600">
                      この価格には SKU が設定されていないため購入できません
                    </div>
                  )}

                  {sku && shouldHideBuy ? (
                    <div className="text-sm opacity-70">
                      {policy === 'single'
                        ? '購入済み（再購入不可）'
                        : '購入済み（期限内）'}
                    </div>
                  ) : sku ? (
                    <form action={Buy}>
                      <input
                        type="hidden"
                        name="price_id"
                        value={p.stripe_price_id}
                      />
                      <input
                        type="hidden"
                        name="sku"
                        value={sku}
                      />
                      <input
                        type="hidden"
                        name="duration_days"
                        value={String(md.duration_days ?? '')}
                      />
                      <input
                        type="hidden"
                        name="policy"
                        value={policy}
                      />
                      <button className="px-3 py-2 rounded bg-black text-white text-sm">
                        決済
                      </button>
                    </form>
                  ) : null}

                  {isOwned && sku && (
                    <Link
                      href={entryPath}
                      className="px-3 py-2 rounded border text-sm"
                    >
                      メニューへ
                    </Link>
                  )}
                </div>

                {sku && (
                  <Link
                    href={`/product/${encodeURIComponent(sku)}`}
                    className="mt-3 inline-block text-sm underline"
                  >
                    詳細を見る
                  </Link>
                )}
              </div>
            )
          })}
        </div>
      </section>
    </main>
  )
}
