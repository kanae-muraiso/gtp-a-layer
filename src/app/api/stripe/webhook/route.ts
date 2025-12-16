// src/app/api/stripe/webhook/route.ts

import { NextRequest, NextResponse } from "next/server"
import Stripe from "stripe"
import { createClient } from "@supabase/supabase-js"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)
const supaAdmin = () =>
createClient(
             process.env.NEXT_PUBLIC_SUPABASE_URL!,
             process.env.SUPABASE_SERVICE_ROLE_KEY!
             )

export async function POST(req: NextRequest) {
    const sig = req.headers.get("stripe-signature")!
    const raw = await req.text()
    
    try {
        const event = stripe.webhooks.constructEvent(
                                                     raw,
                                                     sig,
                                                     process.env.STRIPE_WEBHOOK_SECRET!
                                                     )
        
        // ① まず到達ログを残す
        const supa = supaAdmin()
        await supa.from("webhook_logs").insert({
            event_type: event.type,
            event_id: event.id,
            payload: event as any,
        })
        
        switch (event.type) {
            case "price.created":
            case "price.updated": {
                const price = event.data.object as Stripe.Price
                const prod =
                typeof price.product === "string"
                ? await stripe.products.retrieve(price.product)
                : price.product
                const md = price.metadata ?? {}
                const hasSku = !!md.sku
                const hasExpiry = !!md.duration_days || !!md.hard_expiry_utc
                
                await supa.from("catalog_prices").upsert({
                    stripe_price_id: price.id,
                    product_name: prod && "name" in prod ? prod.name : "",
                    price_name: price.nickname ?? price.id,
                    unit_amount: price.unit_amount ?? 0,
                    currency: price.currency,
                    active: !!price.active && hasSku && hasExpiry,
                    metadata: { ...md, __incomplete: !(hasSku && hasExpiry) } as any,
                    updated_at: new Date().toISOString(),
                })
                
                break
            }
                
            case "checkout.session.completed": {
                const s = event.data.object as Stripe.Checkout.Session
                const userId = (s.client_reference_id as string) || ""
                if (!userId) throw new Error("client_reference_id missing")
                    
                    const sku =
                    (s.metadata?.sku as string) ||
                    (s.metadata?.stripe_price_id as string)
                    const policy = (s.metadata?.policy as string) || "renew"
                    const days =
                    (s.metadata?.duration_days && Number(s.metadata.duration_days)) || 14
                    const now = new Date()
                    const newEnd = new Date(now.getTime() + days * 24 * 60 * 60 * 1000)
                    
                    // purchases はこれまで通り（stripe_customer_id は null 許容になっている前提）
                    const { data: pur, error: pErr } = await supa
                .from("purchases")
                .insert({
                    user_id: userId,
                    stripe_event_id: event.id,
                    stripe_customer_id: (s.customer as string) ?? null,
                    stripe_payment_intent_id: s.payment_intent as string,
                    amount: s.amount_total ?? 0,
                    currency: s.currency ?? "jpy",
                    raw: s as any,
                })
                .select()
                .single()
                if (pErr) throw pErr
                    
                    if (policy === "single") {
                        const { data: exists } = await supa
                        .from("entitlements")
                        .select("id")
                        .eq("user_id", userId)
                        .eq("sku", sku)
                        .limit(1)
                        if (exists && exists.length) break
                            
                            const { error: e1 } = await supa.from("entitlements").insert({
                                user_id: userId,
                                sku,
                                start_at: now.toISOString(),
                                end_at: newEnd.toISOString(),
                                source_purchase_id: pur!.id,
                            })
                        if (e1) throw e1
                            break
                            }
                
                if (policy === "renew") {
                    const { data: active } = await supa
                    .from("entitlements")
                    .select("id, end_at")
                    .eq("user_id", userId)
                    .eq("sku", sku)
                    .gte("end_at", now.toISOString())
                    .limit(1)
                    
                    if (active && active.length) {
                        const { error: e2 } = await supa
                        .from("entitlements")
                        .update({ end_at: newEnd.toISOString() })
                        .eq("id", active[0].id)
                        if (e2) throw e2
                            } else {
                                const { error: e3 } = await supa.from("entitlements").insert({
                                    user_id: userId,
                                    sku,
                                    start_at: now.toISOString(),
                                    end_at: newEnd.toISOString(),
                                    source_purchase_id: pur!.id,
                                })
                                if (e3) throw e3
                                    }
                    break
                }
                
                // policy === 'stack'（常に追加でOK）
                const { error: e4 } = await supa.from("entitlements").insert({
                    user_id: userId,
                    sku,
                    start_at: now.toISOString(),
                    end_at: newEnd.toISOString(),
                    source_purchase_id: pur!.id,
                })
                if (e4) throw e4
                    break
                    }
                
            default:
                break
        }
        
        return NextResponse.json({ ok: true })
    } catch (e: any) {
        // ③ 例外は Supabase に保存（後から理由を読める）
        try {
            await supaAdmin().from("webhook_errors").insert({
                event_type: "unknown/failed",
                reason: e?.message ?? String(e),
                payload: null,
            })
        } catch (err) {
            // noop
        }
        return new NextResponse(`Webhook Error: ${e?.message ?? String(e)}`, {
            status: 400,
        })
    }
}
