// src/app/api/stripe/webhook/route.ts

import Stripe from "stripe";

export const runtime = "nodejs"; // 念のため（Edgeで動かさない）

function getStripe() {
  const secretKey = process.env.STRIPE_SECRET_KEY; // ←あなたの変数名に合わせる
  if (!secretKey) return null;

  return new Stripe(secretKey, {
    // apiVersionは入れても入れなくてもOK（入れるなら自分のコードに合わせる）
    apiVersion: "2024-06-20" as any,
  });
}

export async function POST(req: Request) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  // ✅ まだStripe未設定なら「ビルドを落とさず」501で返す
  if (!stripe || !webhookSecret) {
    return new Response("Stripe webhook not configured", { status: 501 });
  }

  const sig = req.headers.get("stripe-signature");
  if (!sig) return new Response("Missing stripe-signature", { status: 400 });

  const body = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
  } catch (err) {
    return new Response(`Webhook Error`, { status: 400 });
  }

  // TODO: event.type に応じた処理（既存ロジックをここに移植）
  return new Response("ok", { status: 200 });
}
