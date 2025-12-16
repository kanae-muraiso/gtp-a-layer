// src/app/admin/catalog/new/page.tsx

import { redirect } from 'next/navigation'
import { supaServer } from '@/lib/supa-server'

// ★あなたの管理者メールアドレスに変えてください
const ADMIN_EMAILS = ['kanae@muraiso.jp']

// 保存用 Server Action
async function saveCatalogItem(formData: FormData) {
  'use server'

  const supa = await supaServer()
  const { data: { user } } = await supa.auth.getUser()

  if (!user) {
    redirect('/auth?returnTo=/admin/catalog/new')
  }

  const email = user.email ?? ''
  const isAdmin = ADMIN_EMAILS.includes(email)
  if (!isAdmin) {
    throw new Error('Not authorized')
  }

  const stripePriceId = String(formData.get('stripe_price_id') ?? '').trim()
  const sku = String(formData.get('sku') ?? '').trim()
  const productName = String(formData.get('product_name') ?? '').trim()
  const priceName = String(formData.get('price_name') ?? '').trim()
  const unitAmountStr = String(formData.get('unit_amount') ?? '').trim()
  const currency = String(formData.get('currency') ?? 'jpy').trim().toLowerCase()
  const policy = String(formData.get('policy') ?? 'renew').trim()
  const durationStr = String(formData.get('duration_days') ?? '').trim()
  const activeStr = String(formData.get('active') ?? 'true')

  if (!stripePriceId) {
    throw new Error('Stripe Price ID は必須です')
  }
  if (!sku) {
    throw new Error('SKU は必須です')
  }
  if (!unitAmountStr) {
    throw new Error('金額は必須です')
  }

  const unitAmount = Number(unitAmountStr)
  if (Number.isNaN(unitAmount) || unitAmount <= 0) {
    throw new Error('金額は正の数値で入力してください')
  }

  let durationDays: number | null = null
  if (durationStr) {
    const n = Number(durationStr)
    if (!Number.isNaN(n) && n > 0) {
      durationDays = n
    }
  }

  const metadata: Record<string, any> = {
    sku,
    policy,
  }
  if (durationDays !== null) {
    metadata.duration_days = durationDays
  }

  const active = activeStr === 'true'

  const { error } = await supa
    .from('catalog_prices')
    .upsert({
      stripe_price_id: stripePriceId,
      product_name: productName || sku,
      price_name: priceName || '',
      unit_amount: unitAmount,
      currency,
      metadata,
      active,
    })

  if (error) {
    throw new Error(error.message)
  }

  // 保存後は、その SKU の商品説明編集画面へ
  redirect(`/admin/products/${encodeURIComponent(sku)}`)
}

// このページには params がないので普通の型でOK
export default async function AdminCatalogNewPage() {
  const supa = await supaServer()
  const { data: { user } } = await supa.auth.getUser()

  if (!user) {
    redirect('/auth?returnTo=/admin/catalog/new')
  }

  const email = user.email ?? ''
  const isAdmin = ADMIN_EMAILS.includes(email)

  if (!isAdmin) {
    return (
      <main className="p-6 space-y-4">
        <h1 className="text-2xl font-bold">カタログ登録</h1>
        <p className="text-red-600 text-sm">
          このページにアクセスする権限がありません。
        </p>
      </main>
    )
  }

  return (
    <main className="p-6 space-y-6 max-w-xl">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">新しい価格を登録</h1>
        <p className="text-sm opacity-70">
          Stripe ダッシュボードで作成した Price の情報を登録します。
        </p>
        <p className="text-xs opacity-50">
          保存後、自動的に商品説明編集ページ（/admin/products/[sku]）に移動します。
        </p>
        <p className="text-xs opacity-70">
          管理者: {email}
        </p>
      </header>

      <form action={saveCatalogItem} className="space-y-4">
        <div className="space-y-1">
          <label className="block text-sm font-medium">
            Stripe Price ID
          </label>
          <input
            name="stripe_price_id"
            className="w-full border rounded p-2 text-sm font-mono"
            placeholder="例: price_xxxxxxxxxxxxx"
          />
          <p className="text-xs opacity-70">
            Stripe ダッシュボードの Price 詳細画面に表示される ID を貼り付けてください。
          </p>
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium">
            SKU
          </label>
          <input
            name="sku"
            className="w-full border rounded p-2 text-sm"
            placeholder="例: product_core2, product_es3 など"
          />
          <p className="text-xs opacity-70">
            metadata.sku と一致させることをおすすめします。
          </p>
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium">
            Product 名（任意）
          </label>
          <input
            name="product_name"
            className="w-full border rounded p-2 text-sm"
            placeholder="例: 就活GTP 27卒 Core 2日間コース"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium">
            Price 名（任意）
          </label>
          <input
            name="price_name"
            className="w-full border rounded p-2 text-sm"
            placeholder="例: 一括払い / ES3社パック など"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium">
            金額（通貨単位）
          </label>
          <input
            name="unit_amount"
            type="number"
            className="w-full border rounded p-2 text-sm"
            placeholder="例: 9800"
          />
          <p className="text-xs opacity-70">
            JPY の場合は「9800」と入力すると 9,800円として扱われます。
          </p>
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium">
            通貨
          </label>
          <input
            name="currency"
            defaultValue="jpy"
            className="w-full border rounded p-2 text-sm"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium">
            ポリシー
          </label>
          <select
            name="policy"
            defaultValue="single"
            className="w-full border rounded p-2 text-sm"
          >
            <option value="single">single（1回きり・再購入不可）</option>
            <option value="renew">renew（期間内は再購入不可・延長で再購入）</option>
            <option value="stack">stack（積み増し可）</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium">
            duration_days（任意）
          </label>
          <input
            name="duration_days"
            type="number"
            className="w-full border rounded p-2 text-sm"
            placeholder="例: 30（30日間有効）"
          />
          <p className="text-xs opacity-70">
            期間制の商品だけ入力してください。未入力なら「期間なし」として扱います。
          </p>
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium">
            有効 / 無効
          </label>
          <select
            name="active"
            defaultValue="true"
            className="w-full border rounded p-2 text-sm"
          >
            <option value="true">有効（商品リストに表示する）</option>
            <option value="false">無効（商品リストから隠す）</option>
          </select>
        </div>

        <div className="flex gap-2 mt-4">
          <button
            type="submit"
            className="px-4 py-2 rounded bg-black text-white text-sm"
          >
            保存して商品説明の編集へ進む
          </button>
        </div>
      </form>
    </main>
  )
}
