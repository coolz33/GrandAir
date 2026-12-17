// Grand Air 2027 · Webhook Stripe → base Supabase
//
// Stripe appelle cette fonction après chaque paiement. Elle vérifie la
// signature Stripe, puis passe la commande correspondante en « payée »
// (ou « annulée » / « remboursée »). C'est le SEUL endroit qui peut marquer
// une commande comme payée : le site public n'en a pas le droit.
//
// Déploiement (voir BASE-DE-DONNEES.md) :
//   supabase functions deploy stripe-webhook --no-verify-jwt
//   supabase secrets set STRIPE_SECRET_KEY=sk_test_... STRIPE_WEBHOOK_SECRET=whsec_...

import Stripe from "npm:stripe@17"
import { createClient } from "npm:@supabase/supabase-js@2"

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") ?? "")
const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? ""
const db = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
  auth: { persistSession: false },
})

/** "GA27-ABC123-Q2-NL1" → "GA27-ABC123" */
const referenceDe = (clientRef: string | null | undefined) => (clientRef ?? "").match(/^GA27-[A-Z0-9]{6}/)?.[0] ?? null

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Méthode non autorisée", { status: 405 })

  const signature = req.headers.get("stripe-signature")
  if (!signature) return new Response("Signature manquante", { status: 400 })

  let event: Stripe.Event
  try {
    event = await stripe.webhooks.constructEventAsync(await req.text(), signature, webhookSecret)
  } catch {
    return new Response("Signature invalide", { status: 400 })
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const s = event.data.object as Stripe.Checkout.Session
        const ref = referenceDe(s.client_reference_id)
        if (!ref || s.payment_status !== "paid") break
        const { error } = await db
          .from("commandes")
          .update({
            statut: "payee",
            stripe_session_id: s.id,
            stripe_payment_intent: typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id ?? null,
            montant_paye: (s.amount_total ?? 0) / 100,
            payee_at: new Date().toISOString(),
          })
          .eq("reference", ref)
          .neq("statut", "payee")
        if (error) throw error
        break
      }

      case "checkout.session.expired":
      case "checkout.session.async_payment_failed": {
        const s = event.data.object as Stripe.Checkout.Session
        const ref = referenceDe(s.client_reference_id)
        if (!ref) break
        const { error } = await db.from("commandes").update({ statut: "annulee" }).eq("reference", ref).eq("statut", "en_attente")
        if (error) throw error
        break
      }

      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge
        const pi = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id
        if (!pi || !charge.refunded) break
        const { error } = await db.from("commandes").update({ statut: "remboursee" }).eq("stripe_payment_intent", pi)
        if (error) throw error
        break
      }
    }
  } catch (e) {
    console.error("Erreur base de données", e)
    return new Response("Erreur interne", { status: 500 }) // Stripe réessaiera
  }

  return new Response(JSON.stringify({ recu: true }), { headers: { "Content-Type": "application/json" } })
})
