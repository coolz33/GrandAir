import { useEffect, useMemo, useState, type FormEvent } from "react"

import { BlurFade } from "@/components/ui/blur-fade"
import { MagicCard } from "@/components/ui/magic-card"
import { ShimmerButton } from "@/components/ui/shimmer-button"
import { cn } from "@/lib/utils"
import { STRIPE_PAYMENT_LINK } from "@/config"
import { creerCommande, dbOn } from "@/lib/db"
import { RgpdNotice } from "@/components/rgpd"

/**
 * Billetterie Grand Air 2027 (maquette).
 * Tarifs : seul le 12 € prévente est issu de la campagne ; les autres sont à valider avec le client.
 * Aucun paiement réel : la validation génère une réservation de démonstration.
 */

type Ticket = {
  id: string
  name: string
  when: string
  price: number
  onSite?: number
  perks: string[]
  accent: string
  tag?: string
}

const TICKETS: Ticket[] = [
  {
    id: "concerts",
    name: "Soirée concerts",
    when: "Sam. 29 mai · 19h – 1h",
    price: 12,
    onSite: 15,
    perks: ["5 groupes lyonnais sur la grande scène", "Golden hour au coucher du soleil", "Gobelet consigné offert"],
    accent: "#1b1650",
    tag: "Prévente",
  },
]

/** Tout le reste est en accès libre — pas besoin de billet. */
const FREE = [
  { when: "Samedi 29 mai · 14h – 19h", what: "Marché de 30 créateurs, food trucks, stands d'associations" },
  { when: "Dimanche 30 mai · 10h – 19h", what: "Brunch, ateliers enfants, scène ouverte, marché, food trucks" },
]

const AMBASSADOR_PRICE = 10
const MAX_PER_TICKET = 8
const euro = (n: number) => (n === 0 ? "Gratuit" : `${n} €`)

function Stepper({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="flex items-center gap-3" role="group" aria-label={`Quantité ${label}`}>
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - 1))}
        disabled={value === 0}
        aria-label={`Retirer un billet ${label}`}
        className="grid h-10 w-10 place-items-center rounded-full border-2 border-nuit text-xl font-bold transition hover:bg-nuit hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-nuit"
      >
        −
      </button>
      <span className="w-6 text-center font-display text-2xl tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(MAX_PER_TICKET, value + 1))}
        disabled={value === MAX_PER_TICKET}
        aria-label={`Ajouter un billet ${label}`}
        className="grid h-10 w-10 place-items-center rounded-full border-2 border-nuit bg-nuit text-xl font-bold text-white transition hover:bg-manche hover:border-manche disabled:opacity-30"
      >
        +
      </button>
    </div>
  )
}

type Booking = { ref: string; name: string; email: string; lines: { t: Ticket; q: number }[]; total: number; newsletter: boolean; paid: boolean }

const PENDING_KEY = "ga27-commande"

export function Ticketing() {
  const [qty, setQty] = useState<Record<string, number>>({})
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [accept, setAccept] = useState(false)
  const [booking, setBooking] = useState<Booking | null>(null)
  const [code, setCode] = useState("")
  const [newsletter, setNewsletter] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const stripeOn = STRIPE_PAYMENT_LINK.length > 0

  // Retour de Stripe : ?paiement=ok (succès) ou ?paiement=annule
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const status = params.get("paiement")
    if (!status) return
    const raw = sessionStorage.getItem(PENDING_KEY)
    if (status === "ok" && raw) {
      const saved = JSON.parse(raw) as { ref: string; name: string; email: string; qty: Record<string, number>; total: number; newsletter: boolean }
      const savedLines = TICKETS.filter((t) => (saved.qty[t.id] ?? 0) > 0).map((t) => ({ t, q: saved.qty[t.id] }))
      setBooking({ ref: saved.ref, name: saved.name, email: saved.email, lines: savedLines, total: saved.total, newsletter: saved.newsletter, paid: true })
      sessionStorage.removeItem(PENDING_KEY)
    } else if (status === "annule") {
      setNotice("Paiement annulé : ton panier n'a pas été débité. Tu peux réessayer quand tu veux.")
    }
    window.history.replaceState(null, "", window.location.pathname + "#billets")
    requestAnimationFrame(() => document.getElementById("billets")?.scrollIntoView())
  }, [])
  /** Code ambassadeur (démo) : format GA-XXXX → soirée concerts à 10 €. */
  const codeOk = /^GA-[A-Z0-9]{3,12}$/i.test(code.trim())
  const unit = (t: Ticket) => (codeOk && t.id === "concerts" ? AMBASSADOR_PRICE : t.price)

  const lines = useMemo(() => TICKETS.filter((t) => (qty[t.id] ?? 0) > 0).map((t) => ({ t, q: qty[t.id] })), [qty])
  const count = lines.reduce((s, l) => s + l.q, 0)
  const total = lines.reduce((s, l) => s + l.q * unit(l.t), 0)
  const savings = lines.reduce((s, l) => s + l.q * ((l.t.onSite ?? l.t.price) - unit(l.t)), 0)
  const onlyKids = count > 0 && lines.every((l) => l.t.price === 0)
  const canSubmit = count > 0 && !onlyKids && name.trim().length > 1 && /\S+@\S+\.\S+/.test(email) && accept

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!canSubmit || sending) return
    const ref = "GA27-" + Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("")
    let finalTotal = total

    // Enregistrement en base (statut « en attente ») avant le paiement
    if (dbOn) {
      setSending(true)
      setNotice(null)
      try {
        finalTotal = await creerCommande({
          reference: ref,
          nom: name.trim(),
          email: email.trim(),
          quantite: count,
          code: codeOk ? code.trim().toUpperCase() : null,
          newsletter,
        })
      } catch {
        setSending(false)
        setNotice("La réservation n'a pas pu être enregistrée. Vérifie ta connexion et réessaie dans un instant.")
        return
      }
      setSending(false)
    }

    if (stripeOn) {
      // Paiement Stripe (Payment Link) : e-mail pré-rempli, code ambassadeur appliqué
      // comme code promo Stripe, choix newsletter transmis dans la référence.
      sessionStorage.setItem(PENDING_KEY, JSON.stringify({ ref, name: name.trim(), email: email.trim(), qty, total: finalTotal, newsletter }))
      const url = new URL(STRIPE_PAYMENT_LINK)
      url.searchParams.set("prefilled_email", email.trim())
      url.searchParams.set("locale", "fr")
      url.searchParams.set("client_reference_id", `${ref}-Q${count}-NL${newsletter ? 1 : 0}`)
      if (codeOk) url.searchParams.set("prefilled_promo_code", code.trim().toUpperCase())
      window.location.href = url.toString()
      return
    }

    setBooking({ ref, name: name.trim(), email: email.trim(), lines, total: finalTotal, newsletter, paid: false })
    requestAnimationFrame(() => document.getElementById("billets")?.scrollIntoView({ behavior: "smooth" }))
  }

  const reset = () => {
    requestAnimationFrame(() => document.getElementById("billets")?.scrollIntoView({ behavior: "smooth" }))
    setBooking(null)
    setQty({})
    setName("")
    setEmail("")
    setAccept(false)
    setCode("")
    setNewsletter(false)
    setNotice(null)
  }

  return (
    <section id="billets" className="relative -mt-12 scroll-mt-20 rounded-t-[2.5rem] bg-ciel px-5 pt-20 pb-28">
      <div className="mx-auto max-w-6xl">
        <BlurFade inView>
          <p className="inline-block rounded-full bg-white px-4 py-1 text-sm font-bold uppercase tracking-wider">
            Billetterie · prévente ouverte
          </p>
          <h2 className="mt-4 font-display text-4xl text-nuit sm:text-5xl md:text-6xl">Prends ton bol d'air</h2>
          <p className="mt-3 max-w-xl text-lg">
            Seule la soirée concerts du samedi est payante : 12 € en prévente ici, 15 € sur place. Tout le reste est gratuit.
          </p>
        </BlurFade>

        {booking ? (
          <BlurFade>
            <div className="mx-auto mt-10 max-w-xl overflow-hidden rounded-[2rem] border-4 border-nuit bg-white shadow-[0_10px_0_#1b1650]">
              <div className="bg-nuit px-8 py-6 text-white">
                <p className="text-sm uppercase tracking-widest text-ciel">Réservation confirmée</p>
                <p className="mt-1 font-display text-4xl">Merci {booking.name.split(" ")[0]} !</p>
              </div>
              <div className="space-y-4 px-8 py-6">
                <p>
                  Référence <strong className="font-display text-xl text-manche">{booking.ref}</strong>
                </p>
                <ul className="divide-y divide-nuit/10">
                  {booking.lines.map(({ t, q }) => (
                    <li key={t.id} className="flex justify-between py-2">
                      <span>
                        {q} × {t.name}
                      </span>
                      <span className="font-bold">{euro(q * unit(t))}</span>
                    </li>
                  ))}
                </ul>
                <p className="flex justify-between border-t-2 border-dashed border-nuit pt-3 font-display text-2xl">
                  <span>Total</span>
                  <span>{euro(booking.total)}</span>
                </p>
                <p className="text-sm text-nuit/70">
                  Tes billets seront envoyés à <strong>{booking.email}</strong>. Présente le QR code à l'entrée.
                </p>
                {booking.newsletter && (
                  <p className="rounded-xl bg-ciel-pale px-4 py-2 text-sm">📬 C'est noté, tu recevras la newsletter Grand Air.</p>
                )}
                <p className="rounded-xl bg-crepuscule/50 px-4 py-2 text-sm">
                  {booking.paid ? "Paiement confirmé par Stripe. Ton reçu t'a été envoyé par e-mail." : "Mode démo : aucune transaction réelle n'a été effectuée."}
                </p>
                <button type="button" onClick={reset} className="font-bold underline decoration-manche decoration-2 underline-offset-4">
                  Faire une nouvelle réservation
                </button>
              </div>
            </div>
          </BlurFade>
        ) : (
          <form onSubmit={submit} className="mt-10 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
            {/* Tarifs */}
            <div className="grid items-start gap-5 sm:grid-cols-2">
              {TICKETS.map((t, i) => {
                const q = qty[t.id] ?? 0
                return (
                  <BlurFade key={t.id} inView delay={0.06 * i}>
                    <MagicCard gradientFrom="#ff5a1f" gradientTo="#ffb0d0" gradientColor="rgba(155,216,255,0.25)" className="h-full rounded-[1.75rem]">
                      <div
                        className={cn(
                          "relative flex h-full flex-col rounded-[1.75rem] border-4 bg-white p-6 transition",
                          q > 0 ? "border-manche" : "border-nuit"
                        )}
                      >
                        <span className="mb-3 block h-2 w-12 rounded-full" style={{ background: t.accent }} />
                        <h3 className="flex flex-wrap items-center gap-2 font-display text-2xl">
                          {t.name}
                          {t.tag && (
                            <span className="rounded-full bg-manche px-3 py-0.5 font-body text-xs font-bold uppercase text-white">{t.tag}</span>
                          )}
                        </h3>
                        <p className="text-sm text-nuit/70">{t.when}</p>
                        <p className="mt-3 flex items-baseline gap-2">
                          <span className="font-display text-4xl text-manche">{euro(t.price)}</span>
                          {t.onSite && <span className="text-sm text-nuit/60 line-through">{t.onSite} € sur place</span>}
                        </p>
                        <ul className="mt-3 flex-1 space-y-1 text-sm">
                          {t.perks.map((p) => (
                            <li key={p} className="flex gap-2">
                              <span aria-hidden className="text-manche">●</span>
                              {p}
                            </li>
                          ))}
                        </ul>
                        <div className="mt-5">
                          <Stepper label={t.name} value={q} onChange={(v) => setQty((s) => ({ ...s, [t.id]: v }))} />
                        </div>
                      </div>
                    </MagicCard>
                  </BlurFade>
                )
              })}
              <BlurFade inView delay={0.08}>
                <div className="flex flex-col rounded-[1.75rem] border-4 border-dashed border-nuit bg-ciel-pale p-6">
                  <span className="mb-3 block h-2 w-12 rounded-full bg-parc" />
                  <h3 className="font-display text-2xl">Entrée libre</h3>
                  <p className="text-sm text-nuit/70">Pas besoin de billet</p>
                  <p className="mt-3 font-display text-4xl text-parc">Gratuit</p>
                  <ul className="mt-3 flex-1 space-y-3 text-sm">
                    {FREE.map((f) => (
                      <li key={f.when}>
                        <span className="block font-bold">{f.when}</span>
                        {f.what}
                      </li>
                    ))}
                  </ul>
                </div>
              </BlurFade>
            </div>

            {/* Panier */}
            <aside id="panier" aria-label="Récapitulatif" className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
              <div className="rounded-[2rem] border-4 border-nuit bg-white p-6 shadow-[0_10px_0_#1b1650]">
                <h3 className="font-display text-3xl">Ton panier</h3>
                {count === 0 ? (
                  <p className="mt-3 text-nuit/70">Aucun billet pour l'instant. Ajoute-en avec le bouton +.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-nuit/10">
                    {lines.map(({ t, q }) => (
                      <li key={t.id} className="flex justify-between py-2">
                        <span>
                          {q} × {t.name}
                        </span>
                        <span className="font-bold">{euro(q * unit(t))}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-3 flex justify-between border-t-2 border-dashed border-nuit pt-3 font-display text-2xl">
                  <span>Total</span>
                  <span>{count === 0 ? "0 €" : euro(total)}</span>
                </p>
                {savings > 0 && (
                  <p className="mt-1 text-sm font-bold text-parc">
                    Tu économises {savings} € {codeOk ? "grâce à ton ambassadeur·rice" : "grâce à la prévente"}.
                  </p>
                )}

                <label className="mt-4 block rounded-2xl bg-ciel-pale p-3">
                  <span className="text-sm font-bold">Code ambassadeur (facultatif)</span>
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="GA-XXXX"
                    aria-describedby="code-etat"
                    className={cn(
                      "mt-2 w-full rounded-xl border-2 bg-white px-4 py-2 font-bold tracking-wider outline-none",
                      code && !codeOk ? "border-manche" : codeOk ? "border-parc" : "border-nuit/30 focus:border-manche"
                    )}
                  />
                  <span id="code-etat" aria-live="polite" className="mt-1 block text-xs font-bold">
                    {codeOk ? <span className="text-parc">✓ Code appliqué : soirée concerts à 10 €</span> : code ? <span className="text-manche">Format attendu : GA-XXXX</span> : null}
                  </span>
                </label>
                {onlyKids && (
                  <p className="mt-2 rounded-xl bg-crepuscule/60 px-3 py-2 text-sm">
                    Les billets enfants s'accompagnent d'au moins un billet adulte.
                  </p>
                )}

                <div className="mt-5 space-y-3">
                  <label className="block">
                    <span className="text-sm font-bold">Nom et prénom</span>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoComplete="name"
                      required
                      className="mt-1 w-full rounded-xl border-2 border-nuit/30 px-4 py-2.5 outline-none focus:border-manche"
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-bold">E-mail (pour recevoir les billets)</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      required
                      className="mt-1 w-full rounded-xl border-2 border-nuit/30 px-4 py-2.5 outline-none focus:border-manche"
                    />
                  </label>
                  <label className="flex items-start gap-2 rounded-xl bg-crepuscule/30 p-3 text-sm">
                    <input type="checkbox" checked={newsletter} onChange={(e) => setNewsletter(e.target.checked)} className="mt-1 h-4 w-4 accent-[#ff5a1f]" />
                    <span>
                      <strong>Je veux recevoir la newsletter Grand Air</strong>
                      <span className="block text-xs text-nuit/70">Annonces des groupes, programme, bons plans. Désinscription en un clic.</span>
                    </span>
                  </label>
                  <label className="flex items-start gap-2 text-sm">
                    <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} className="mt-1 h-4 w-4 accent-[#ff5a1f]" />
                    J'accepte les conditions de vente (billets nominatifs, non remboursables sauf annulation).
                  </label>
                </div>

                <ShimmerButton
                  type="submit"
                  disabled={!canSubmit || sending}
                  background="#ff5a1f"
                  shimmerColor="#ffffff"
                  borderRadius="999px"
                  className="mt-6 w-full py-3 font-display text-lg text-white shadow-[0_6px_0_#1b1650] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {sending ? "Enregistrement…" : total > 0 ? `${stripeOn ? "Payer" : "Réserver"} · ${euro(total)}` : "Réserver"}
                </ShimmerButton>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-nuit/60">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                  {stripeOn ? "Paiement sécurisé par Stripe · CB, Apple Pay, Google Pay" : "Mode démo : le paiement Stripe n'est pas encore configuré"}
                </p>
                {notice && <p className="mt-3 rounded-xl bg-crepuscule/60 px-3 py-2 text-sm" role="status">{notice}</p>}
                <RgpdNotice className="mt-4">
                  Tes nom et e-mail servent à gérer ta réservation et t'envoyer tes billets. Le paiement est traité par Stripe : on ne voit
                  jamais ta carte. La newsletter n'est envoyée que si tu as coché la case.
                </RgpdNotice>
              </div>
            </aside>
          </form>
        )}

        {/* Barre panier fixe — mobile / tablette */}
        {!booking && count > 0 && (
          <a
            href="#panier"
            className="fixed inset-x-3 bottom-3 z-30 flex items-center justify-between rounded-full bg-nuit px-5 py-3 text-white shadow-[0_6px_0_#ff5a1f] lg:hidden"
          >
            <span className="font-bold">
              {count} billet{count > 1 ? "s" : ""} · {euro(total)}
            </span>
            <span className="font-display text-manche">Panier →</span>
          </a>
        )}
      </div>
    </section>
  )
}
