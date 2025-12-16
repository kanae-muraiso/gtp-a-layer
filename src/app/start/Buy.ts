// src/app/start/Buy.ts
'use server'

import Stripe from 'stripe'
import { redirect } from 'next/navigation'
import { supaServer } from '@/lib/supa-server'

export default async function Buy(formData: FormData) {
  const priceId = String(formData.get('price_id') || '')
  const sku = String(formData.get('sku') || '')
  const duration = String(formData.get('duration_days') || '')
  const policy = String(formData.get('policy') || 'renew')

  const { data: { user } } = await (await supaServer()).auth.getUser()
  if (!user || !priceId || !sku) redirect('/start')

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_BASE_URL}/start?ok=1`,
    cancel_url:  `${process.env.NEXT_PUBLIC_BASE_URL}/start?canceled=1`,
    client_reference_id: user.id,
    metadata: { stripe_price_id: priceId, sku, duration_days: duration, policy }
  })
  redirect(session.url!)
}

