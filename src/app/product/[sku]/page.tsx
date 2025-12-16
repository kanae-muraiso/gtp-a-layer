// src/app/product/[sku]/page.tsx

import Link from 'next/link'
import { notFound } from 'next/navigation'
import { supaServer } from '@/lib/supa-server'
import Buy from '@/app/start/Buy'

// ゼロ小数通貨（start と同じ）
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

type ProductPageRow = {
  sku: string
  title: string
  short_description: string
  long_description: string
  is_public: boolean
  entry_path: string | null
}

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

type PageProps = {
  params: Promise<{ sku: string }>
}

export default async function ProductDetailPage(props: PageProps) {
  const { sku: rawSku } = await props.params
  const sku = decodeURIComponent(rawSku)
  const supa = await supaServer()

  // ログイン情報
  const { data: { user } } = await supa.auth.getUser()

  let owned: EntitlementRow[] | null = null
  if (user) {
    const { data } = await supa
      .from('entitlements')
      .select('sku, start_at, end_at')
      .eq('sku', sku)
      .eq('user_id', user.id) as unknown as {
        data: EntitlementRow[] | null
      }
    owned = data ?? []
  }

  const isOwned = (owned ?? []).length > 0
  const ownedInfo = (owned ?? [])[0]

  // 商品説明
  const { data: product, error: productErr } = await supa
    .from('product_pages')
    .select('*')
    .eq('sku', sku)
    .eq('is_public', true)
    .single() as unknown as {
      data: ProductPageRow | null
      error: any
    }

  if (productErr || !product) {
    notFound()
  }

  const entryPath =
    product.entry_path ||
    `/learn?sku=${encodeURIComponent(sku)}`

  // 価格一覧
  const { data: prices, error: priceErr } = await supa
    .from('catalog_prices')
    .select('stripe_price_id, product_name, price_name, unit_amount, currency, metadata, active')
    .eq('active', true) as unknown as {
      data: PriceRow[] | null
      error: any
    }

  if (priceErr) {
    return (
      <main className="p-6">
        <h1 className="text-xl font-semibold">商品詳細</h1>
        <p className="mt-4 text-red-600">
          価格取得エラー：{priceErr.message}
        </p>
      </main>
    )
  }

  const skuPrices = (prices ?? []).filter(p => {
    const md = (p.metadata ?? {}) as Record<string, any>
    return String(md.sku ?? '') === sku
  })

  return (
    <main className="p-6 space-y-8">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{product.title}</h1>
        <div className="text-sm">
          <span className="inline-block rounded bg-gray-100 px-2 py-1">
            SKU: {product.sku}
          </span>
        </div>
      </header>

      <section className="space-y-3">
        <p className="text-base">
          {product.short_description}
        </p>
        <div className="whitespace-pre-wrap text-sm leading-relaxed">
          {product.long_description}
        </div>
      </section>

      {/* 利用状況 */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">利用状況</h2>
        {isOwned && ownedInfo ? (
          <div className="border rounded p-4 space-y-2">
            <p>このプロダクトは購入済みです。</p>
            <p className="text-sm opacity-70">
              有効期限:{' '}
              {new Date(ownedInfo.end_at).toLocaleDateString()}
            </p>
            <Link
              href={entryPath}
              className="inline-block mt-2 px-4 py-2 rounded bg-black text-white text-sm"
            >
              メニューへ進む
            </Link>
          </div>
        ) : (
          <p className="text-sm opacity-70">
            まだこのプロダクトは購入されていません。
          </p>
        )}
      </section>

      {/* 価格と購入 */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">購入</h2>

        {skuPrices.length === 0 ? (
          <p className="text-sm opacity-70">
            現在このプロダクトには購入可能なプランがありません。
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {skuPrices.map((p) => {
              const md = (p.metadata ?? {}) as Record<string, any>
              const policy = String(md.policy ?? 'renew')
              const durationDays = String(md.duration_days ?? '')
              const hideBuy =
                isOwned &&
                (policy === 'single' || policy === 'renew')

              return (
                <div
                  key={p.stripe_price_id}
                  className="border rounded p-4 space-y-2"
                >
                  <div className="font-semibold">
                    {p.price_name || '標準プラン'}
                  </div>
                  <div className="text-xl">
                    {formatAmount(p.unit_amount, p.currency)}{' '}
                    {p.currency.toUpperCase()}
                  </div>

                  <div className="text-xs opacity-70">
                    ポリシー: {policy}{' '}
                    {durationDays && ` / 期間: ${durationDays}日`}
                  </div>

                  {hideBuy ? (
                    <div className="text-sm opacity-70 mt-2">
                      すでに購入済みのため、再購入はできません。
                    </div>
                  ) : user ? (
                    <form action={Buy} className="mt-2">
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
                        value={durationDays}
                      />
                      <input
                        type="hidden"
                        name="policy"
                        value={policy}
                      />
                      <button className="px-3 py-2 rounded bg-black text-white text-sm">
                        決済へ進む
                      </button>
                    </form>
                  ) : (
                    <div className="mt-2 space-y-2">
                      <p className="text-sm opacity-70">
                        購入にはログインが必要です。
                      </p>
                      <div className="flex gap-2 flex-wrap">
                        <Link
                          href={`/auth?mode=signin&returnTo=${encodeURIComponent(`/product/${encodeURIComponent(sku)}`)}`}
                          className="px-3 py-2 rounded border text-sm"
                        >
                          ログイン
                        </Link>
                        <Link
                          href={`/auth?mode=signup&returnTo=${encodeURIComponent(`/product/${encodeURIComponent(sku)}`)}`}
                          className="px-3 py-2 rounded border text-sm"
                        >
                          新規登録
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      <section>
        <Link
          href="/start#catalog"
          className="inline-block px-4 py-2 rounded border text-sm"
        >
          商品リストへ戻る
        </Link>
      </section>
    </main>
  )
}
