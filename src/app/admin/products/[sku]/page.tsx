// src/app/admin/products/[sku]/page.tsx

import Link from 'next/link'
import { redirect } from 'next/navigation'
import { supaServer } from '@/lib/supa-server'

// ★一覧ページと同じメールアドレスにしてください
const ADMIN_EMAILS = ['kanae@muraiso.jp']

type ProductRow = {
  sku: string
  title: string
  short_description: string
  long_description: string
  sort_order: number
  is_public: boolean
  entry_path: string | null
}

// ★ 保存用の Server Action
async function saveProduct(formData: FormData) {
  'use server'

  const supa = await supaServer()
  const { data: { user } } = await supa.auth.getUser()

  if (!user) {
    redirect('/auth?returnTo=/admin/products')
  }

  const email = user.email ?? ''
  const isAdmin = ADMIN_EMAILS.includes(email)

  if (!isAdmin) {
    throw new Error('Not authorized')
  }

  const sku = String(formData.get('sku') ?? '').trim()
  const title = String(formData.get('title') ?? '').trim()
  const shortDescription = String(formData.get('short_description') ?? '').trim()
  const longDescription = String(formData.get('long_description') ?? '').trim()
  const sortOrderStr = String(formData.get('sort_order') ?? '').trim()
  const isPublicStr = String(formData.get('is_public') ?? 'false')
  const entryPathRaw = String(formData.get('entry_path') ?? '').trim()

  if (!sku) {
    throw new Error('SKU は必須です')
  }
  if (!title) {
    throw new Error('タイトルは必須です')
  }
  if (!shortDescription) {
    throw new Error('短い説明は必須です')
  }
  if (!longDescription) {
    throw new Error('詳細説明は必須です')
  }

  const sortOrder = Number.isNaN(Number(sortOrderStr))
    ? 100
    : Number(sortOrderStr)

  const isPublic = isPublicStr === 'true'
  const entryPath = entryPathRaw || null

  const { error } = await supa
    .from('product_pages')
    .upsert({
      sku,
      title,
      short_description: shortDescription,
      long_description: longDescription,
      sort_order: sortOrder,
      is_public: isPublic,
      entry_path: entryPath,
    })

  if (error) {
    throw new Error(error.message)
  }

  redirect('/admin/products')
}

// Next.js 15: params は Promise として受ける
type PageProps = {
  params: Promise<{ sku: string }>
}

export default async function AdminProductEditPage(props: PageProps) {
  const { sku: rawSku } = await props.params
  const skuParam = decodeURIComponent(rawSku)

  const supa = await supaServer()
  const { data: { user } } = await supa.auth.getUser()

  if (!user) {
    redirect(`/auth?returnTo=/admin/products/${encodeURIComponent(skuParam)}`)
  }

  const email = user.email ?? ''
  const isAdmin = ADMIN_EMAILS.includes(email)

  if (!isAdmin) {
    return (
      <main className="p-6 space-y-4">
        <h1 className="text-2xl font-bold">商品編集</h1>
        <p className="text-red-600 text-sm">
          このページにアクセスする権限がありません。
        </p>
      </main>
    )
  }

  const isNew = skuParam === 'new'

  let initial: ProductRow | null = null

  if (!isNew) {
    const { data } = await supa
      .from('product_pages')
      .select('sku, title, short_description, long_description, sort_order, is_public, entry_path')
      .eq('sku', skuParam)
      .single() as unknown as {
        data: ProductRow | null
      }
    initial = data
  }

  const defaultValues: ProductRow = initial ?? {
    sku: isNew ? '' : skuParam,
    title: '',
    short_description: '',
    long_description: '',
    sort_order: 100,
    is_public: true,
    entry_path: null,
  }

  return (
    <main className="p-6 space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">
          {isNew ? '新規商品を作成' : `商品を編集: ${defaultValues.sku}`}
        </h1>
        <div className="text-sm opacity-70">
          管理者: {email}
        </div>
      </header>

      <form action={saveProduct} className="space-y-4 max-w-2xl">
        <div className="space-y-1">
          <label className="block text-sm font-medium">
            SKU（Stripe metadata.sku と一致させてください）
          </label>
          <input
            name="sku"
            defaultValue={defaultValues.sku}
            className="w-full border rounded p-2 text-sm"
            placeholder="例: product1"
          />
          <p className="text-xs opacity-70">
            一度決めたら基本的には変更しないことをおすすめします。
          </p>
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium">タイトル</label>
          <input
            name="title"
            defaultValue={defaultValues.title}
            className="w-full border rounded p-2 text-sm"
            placeholder="例: 就活GTP 27卒 Core 2日間コース"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium">
            短い説明（商品リスト用）
          </label>
          <textarea
            name="short_description"
            defaultValue={defaultValues.short_description}
            className="w-full border rounded p-2 text-sm"
            rows={3}
          />
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium">
            詳細説明（商品ページ用）
          </label>
          <textarea
            name="long_description"
            defaultValue={defaultValues.long_description}
            className="w-full border rounded p-2 text-sm"
            rows={10}
          />
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium">
            並び順（数値が小さいほど上に表示）
          </label>
          <input
            name="sort_order"
            type="number"
            defaultValue={defaultValues.sort_order}
            className="w-full border rounded p-2 text-sm"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium">
            公開状態
          </label>
          <select
            name="is_public"
            defaultValue={defaultValues.is_public ? 'true' : 'false'}
            className="w-full border rounded p-2 text-sm"
          >
            <option value="true">公開</option>
            <option value="false">非公開</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium">
            入口URL（任意）
          </label>
          <input
            name="entry_path"
            defaultValue={defaultValues.entry_path ?? ''}
            className="w-full border rounded p-2 text-sm"
            placeholder="例: /learn?sku=product1 や /english など。未入力なら /learn?sku=SKU になります。"
          />
          <p className="text-xs opacity-70">
            購入済み一覧や商品詳細の「メニューへ」ボタンがこのURLに飛びます。
            空欄の場合は「/learn?sku=このSKU」に自動でフォールバックします。
          </p>
        </div>

        <div className="flex gap-2 mt-4">
          <button
            type="submit"
            className="px-4 py-2 rounded bg-black text-white text-sm"
          >
            保存する
          </button>
          <Link
            href="/admin/products"
            className="px-4 py-2 rounded border text-sm"
          >
            商品一覧に戻る
          </Link>
        </div>
      </form>
    </main>
  )
}
