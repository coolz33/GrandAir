import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react"
import { AnimatePresence, motion } from "motion/react"

import { BlurFade } from "@/components/ui/blur-fade"
import { NumberTicker } from "@/components/ui/number-ticker"
import { ShimmerButton } from "@/components/ui/shimmer-button"
import { cn } from "@/lib/utils"

/**
 * Programme ambassadeurs Grand Air.
 * 20 places max, soirée concerts à 10 € (au lieu de 12 € en prévente),
 * candidature via questionnaire → validation par l'équipe.
 * Maquette : aucune donnée n'est envoyée.
 */

const MISSIONS = [
  { emoji: "📣", title: "Parler du festival", text: "Partager les posts et stories Grand Air, en créer avec ton style, relayer les annonces de groupes." },
  { emoji: "🎟️", title: "Vendre des places à 10 €", text: "Avec ton code perso, ton réseau achète la soirée concerts à 10 € au lieu de 12 €. Amis, famille, collègues, asso, club : chaque place vendue compte pour toi." },
  { emoji: "🎒", title: "Être là le jour J", text: "Porter les couleurs du festival, faire des photos et des vidéos, et raconter le week-end en direct." },
]

const STEPS = [
  { n: "1", title: "Tu remplis le questionnaire", text: "5 minutes pour te présenter, montrer tes réseaux et nous dire comment tu parlerais du festival." },
  { n: "2", title: "L'équipe étudie ta candidature", text: "On sélectionne 20 profils variés, actifs et motivés. Réponse par e-mail sous 7 jours." },
  { n: "3", title: "Tu reçois ton kit ambassadeur", text: "Ton code de vente à 10 €, les visuels à partager et la charte de com." },
  { n: "4", title: "Tu vends et tu partages", text: "Ton réseau achète avec ton code. Les ambassadeurs qui vendent le plus de places seront mis à l'honneur pendant le festival." },
]

const NETWORKS = ["Instagram", "TikTok", "Facebook", "Snapchat", "LinkedIn", "Autre"]
const AUDIENCES = ["Moins de 500", "500 – 2 000", "2 000 – 10 000", "Plus de 10 000"]

type Form = {
  firstName: string
  lastName: string
  email: string
  age: string
  city: string
  networks: string[]
  handle: string
  audience: string
  motivation: string
  plan: string
  commitments: string[]
  consent: boolean
}

const EMPTY: Form = { firstName: "", lastName: "", email: "", age: "", city: "", networks: [], handle: "", audience: "", motivation: "", plan: "", commitments: [], consent: false }

const COMMITMENTS = [
  "Publier au moins 1 post et 3 stories par mois jusqu'au festival",
  "Vendre des places à 10 € à mon réseau avec mon code perso",
  "Respecter la charte de com Grand Air (ton, visuels, valeurs)",
]

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-bold">{label}</span>
      {hint && <span className="block text-xs text-nuit/60">{hint}</span>}
      <div className="mt-1">{children}</div>
    </label>
  )
}

const input = "w-full rounded-xl border-2 border-nuit/25 bg-white px-4 py-2.5 outline-none transition focus:border-manche"

function AmbassadeursContent() {
  const [step, setStep] = useState(0)
  const [f, setF] = useState<Form>(EMPTY)
  const [sent, setSent] = useState(false)
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((s) => ({ ...s, [k]: v }))
  const toggle = (k: "networks" | "commitments", v: string) =>
    setF((s) => ({ ...s, [k]: s[k].includes(v) ? s[k].filter((x) => x !== v) : [...s[k], v] }))

  const valid = [
    f.firstName.trim() && f.lastName.trim() && /\S+@\S+\.\S+/.test(f.email) && f.age && f.city.trim(),
    f.networks.length > 0 && f.handle.trim() && f.audience,
    f.motivation.trim().length >= 30 && f.plan.trim().length >= 30 && f.commitments.length === COMMITMENTS.length && f.consent,
  ]
  const next = () => valid[step] && setStep((s) => Math.min(2, s + 1))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (valid.every(Boolean)) setSent(true)
  }

  return (
    <div className="px-5 pt-14 pb-12 text-white sm:px-10 sm:pt-16">
      <div className="mx-auto max-w-6xl">
        {/* En-tête */}
        <div className="grid items-end gap-10 lg:grid-cols-[1.2fr_1fr]">
          <BlurFade inView>
            <p className="inline-block rounded-full bg-manche px-4 py-1 text-sm font-bold uppercase tracking-wider">Programme ambassadeurs</p>
            <h2 id="ambassadeurs-titre" className="mt-5 font-display text-4xl leading-[0.95] sm:text-6xl">
              Fais souffler <span className="text-ciel">Grand Air</span> sur ton réseau.
            </h2>
            <p className="mt-6 max-w-xl text-lg text-white/85">
              On cherche <strong>20 ambassadeurs</strong> pour porter le festival sur les réseaux et dans la vraie vie. Ton rôle : faire de la com,
              donner envie, et <strong>vendre des places à 10 €</strong> à ton réseau (au lieu de 12 €) grâce à ton code perso. Plus ton réseau suit, plus Grand Air souffle fort.
            </p>
          </BlurFade>
          <BlurFade inView delay={0.1}>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-[2rem] bg-ciel p-6 text-nuit">
                <p className="font-display text-6xl leading-none">
                  <NumberTicker value={20} className="text-nuit" />
                </p>
                <p className="mt-2 font-bold">ambassadeurs maximum</p>
              </div>
              <div className="rounded-[2rem] bg-manche p-6">
                <p className="font-display text-6xl leading-none">
                  <NumberTicker value={10} className="text-white" /> €
                </p>
                <p className="mt-2 font-bold">la place soirée concerts vendue par un ambassadeur <span className="line-through opacity-70">12 €</span></p>
              </div>
              <div className="col-span-2 rounded-[2rem] border-2 border-white/20 p-5 text-sm text-white/80">
                Candidature sur questionnaire · validation par l'équipe · places attribuées jusqu'à ce que les 20 profils soient choisis.
              </div>
            </div>
          </BlurFade>
        </div>

        {/* Missions */}
        <h3 className="mt-20 font-display text-3xl sm:text-4xl">Le rôle de l'ambassadeur</h3>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {MISSIONS.map((m, i) => (
            <BlurFade key={m.title} inView delay={0.06 * i} className="h-full">
              <div className="h-full rounded-[2rem] bg-white/10 p-6 ring-1 ring-white/15">
                <p className="text-4xl" aria-hidden>{m.emoji}</p>
                <p className="mt-3 font-display text-2xl">{m.title}</p>
                <p className="mt-2 text-white/80">{m.text}</p>
              </div>
            </BlurFade>
          ))}
        </div>

        {/* Étapes */}
        <h3 className="mt-20 font-display text-3xl sm:text-4xl">Comment ça marche</h3>
        <ol className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <BlurFade key={s.n} inView delay={0.06 * i} className="h-full">
              <li className="relative h-full rounded-[2rem] bg-white p-6 text-nuit">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-manche font-display text-2xl text-white">{s.n}</span>
                <p className="mt-4 font-display text-xl">{s.title}</p>
                <p className="mt-2 text-nuit/75">{s.text}</p>
              </li>
            </BlurFade>
          ))}
        </ol>

        {/* Questionnaire */}
        <div id="candidature" className="mt-20 scroll-mt-24 overflow-hidden rounded-[2.5rem] bg-white text-nuit shadow-[0_12px_0_#ff5a1f]">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-ciel px-6 py-5 sm:px-10">
            <h3 className="font-display text-3xl">Le questionnaire</h3>
            {!sent && (
              <ol className="flex items-center gap-2" aria-label="Progression">
                {["Toi", "Tes réseaux", "Ta motivation"].map((l, i) => (
                  <li key={l} className="flex items-center gap-2">
                    <span
                      aria-current={step === i ? "step" : undefined}
                      className={cn(
                        "grid h-8 w-8 place-items-center rounded-full border-2 border-nuit text-sm font-bold",
                        i < step ? "bg-parc text-white" : i === step ? "bg-nuit text-white" : "bg-white"
                      )}
                    >
                      {i < step ? "✓" : i + 1}
                    </span>
                    <span className="hidden text-sm font-bold sm:inline">{l}</span>
                    {i < 2 && <span className="h-0.5 w-4 bg-nuit/30" />}
                  </li>
                ))}
              </ol>
            )}
          </div>

          {sent ? (
            <div className="px-6 py-14 text-center sm:px-10">
              <p className="text-5xl" aria-hidden>🌬️</p>
              <p className="mt-4 font-display text-4xl">Candidature envoyée, merci {f.firstName} !</p>
              <p className="mx-auto mt-3 max-w-lg text-lg text-nuit/75">
                L'équipe Grand Air étudie ta candidature et te répond par e-mail (<strong>{f.email}</strong>) sous 7 jours. Si tu es retenu·e, tu
                recevras ton code de vente à 10 € et ton kit de com.
              </p>
              <p className="mx-auto mt-6 max-w-md rounded-xl bg-crepuscule/50 px-4 py-2 text-sm">Maquette : aucune donnée n'a été envoyée.</p>
              <button type="button" onClick={() => { setSent(false); setStep(0); setF(EMPTY) }} className="mt-6 font-bold underline decoration-manche decoration-2 underline-offset-4">
                Remplir une autre candidature
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="px-6 py-8 sm:px-10 sm:py-10">
              <AnimatePresence mode="wait">
                <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
                  {step === 0 && (
                    <fieldset className="grid gap-5 sm:grid-cols-2">
                      <legend className="mb-4 font-display text-2xl">1 · Toi</legend>
                      <Field label="Prénom"><input className={input} value={f.firstName} onChange={(e) => set("firstName", e.target.value)} autoComplete="given-name" required /></Field>
                      <Field label="Nom"><input className={input} value={f.lastName} onChange={(e) => set("lastName", e.target.value)} autoComplete="family-name" required /></Field>
                      <Field label="E-mail"><input type="email" className={input} value={f.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" required /></Field>
                      <Field label="Âge">
                        <select className={input} value={f.age} onChange={(e) => set("age", e.target.value)} required>
                          <option value="">Choisir…</option>
                          {["16 – 17 ans", "18 – 24 ans", "25 – 30 ans", "31 ans et +"].map((a) => <option key={a}>{a}</option>)}
                        </select>
                      </Field>
                      <div className="sm:col-span-2">
                        <Field label="Ville / quartier"><input className={input} value={f.city} onChange={(e) => set("city", e.target.value)} placeholder="Ex. Lyon 7e, Villeurbanne…" required /></Field>
                      </div>
                    </fieldset>
                  )}

                  {step === 1 && (
                    <fieldset className="space-y-6">
                      <legend className="mb-4 font-display text-2xl">2 · Tes réseaux</legend>
                      <div>
                        <p className="text-sm font-bold">Sur quels réseaux es-tu actif·ve ?</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {NETWORKS.map((n) => (
                            <button
                              key={n}
                              type="button"
                              aria-pressed={f.networks.includes(n)}
                              onClick={() => toggle("networks", n)}
                              className={cn("rounded-full border-2 border-nuit px-4 py-2 text-sm font-bold transition", f.networks.includes(n) ? "bg-nuit text-white" : "bg-white hover:bg-ciel-pale")}
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                      </div>
                      <Field label="Ton compte principal" hint="Le @ ou le lien de ton profil le plus actif">
                        <input className={input} value={f.handle} onChange={(e) => set("handle", e.target.value)} placeholder="@toncompte" required />
                      </Field>
                      <div>
                        <p className="text-sm font-bold">Combien de personnes te suivent (au total) ?</p>
                        <div className="mt-2 grid gap-2 sm:grid-cols-4">
                          {AUDIENCES.map((a) => (
                            <label key={a} className={cn("cursor-pointer rounded-xl border-2 px-4 py-3 text-center text-sm font-bold transition", f.audience === a ? "border-manche bg-[#fff1ea]" : "border-nuit/20 hover:border-nuit")}>
                              <input type="radio" name="audience" className="sr-only" checked={f.audience === a} onChange={() => set("audience", a)} />
                              {a}
                            </label>
                          ))}
                        </div>
                        <p className="mt-2 text-xs text-nuit/60">Pas besoin d'être influenceur : un réseau local et engagé compte autant qu'un gros compte.</p>
                      </div>
                    </fieldset>
                  )}

                  {step === 2 && (
                    <fieldset className="space-y-5">
                      <legend className="mb-4 font-display text-2xl">3 · Ta motivation</legend>
                      <Field label="Pourquoi veux-tu devenir ambassadeur·rice de Grand Air ?" hint="30 caractères minimum">
                        <textarea className={cn(input, "min-h-28")} value={f.motivation} onChange={(e) => set("motivation", e.target.value)} required />
                      </Field>
                      <Field label="Comment parlerais-tu du festival à ton réseau ?" hint="Idées de posts, de vidéos, de groupes à mobiliser… (30 caractères minimum)">
                        <textarea className={cn(input, "min-h-28")} value={f.plan} onChange={(e) => set("plan", e.target.value)} required />
                      </Field>
                      <div className="space-y-2 rounded-2xl bg-ciel-pale p-4">
                        <p className="text-sm font-bold">Si je suis retenu·e, je m'engage à :</p>
                        {COMMITMENTS.map((c) => (
                          <label key={c} className="flex items-start gap-3 text-sm">
                            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#ff5a1f]" checked={f.commitments.includes(c)} onChange={() => toggle("commitments", c)} />
                            {c}
                          </label>
                        ))}
                      </div>
                      <label className="flex items-start gap-3 text-sm">
                        <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#ff5a1f]" checked={f.consent} onChange={(e) => set("consent", e.target.checked)} />
                        J'accepte que l'association Les Pieds sur Terre utilise ces informations pour étudier ma candidature.
                      </label>
                    </fieldset>
                  )}
                </motion.div>
              </AnimatePresence>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t-2 border-dashed border-nuit/20 pt-6">
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  className={cn("font-bold underline decoration-ciel decoration-2 underline-offset-4", step === 0 && "invisible")}
                >
                  ← Retour
                </button>
                {step < 2 ? (
                  <button
                    type="button"
                    onClick={next}
                    disabled={!valid[step]}
                    className="rounded-full bg-nuit px-6 py-3 font-display text-lg text-white transition hover:bg-manche disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Étape suivante →
                  </button>
                ) : (
                  <ShimmerButton
                    type="submit"
                    disabled={!valid[2]}
                    background="#ff5a1f"
                    shimmerColor="#ffffff"
                    borderRadius="999px"
                    className="px-7 py-3 font-display text-lg text-white shadow-[0_6px_0_#1b1650] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Envoyer ma candidature
                  </ShimmerButton>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

/* ---------- Ouverture du popup depuis n'importe où ---------- */

const OPEN_EVENT = "ga:ambassadeurs"
export const openAmbassadeurs = () => window.dispatchEvent(new Event(OPEN_EVENT))

/** Encart sur la page : résumé + bouton qui ouvre le popup. */
export function AmbassadeursTeaser() {
  return (
    <section id="ambassadeurs" className="relative -mt-12 scroll-mt-20 overflow-hidden rounded-t-[2.5rem] bg-nuit px-5 pt-24 pb-32 text-white">
      <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.3fr_1fr]">
        <BlurFade inView>
          <p className="inline-block rounded-full bg-manche px-4 py-1 text-sm font-bold uppercase tracking-wider">Programme ambassadeurs</p>
          <h2 className="mt-5 font-display text-5xl leading-[0.95] sm:text-6xl">
            Fais souffler <span className="text-ciel">Grand Air</span> sur ton réseau.
          </h2>
          <p className="mt-6 max-w-xl text-lg text-white/85">
            20 ambassadeurs, un code perso, des places à <strong>10 €</strong> à vendre à ton réseau. Découvre le rôle et candidate en 3 étapes.
          </p>
          <ShimmerButton
            type="button"
            onClick={openAmbassadeurs}
            background="#ff5a1f"
            shimmerColor="#ffffff"
            borderRadius="999px"
            className="mt-8 px-7 py-3 font-display text-lg text-white shadow-[0_6px_0_#9bd8ff]"
          >
            Devenir ambassadeur
          </ShimmerButton>
        </BlurFade>
        <BlurFade inView delay={0.1}>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-[2rem] bg-ciel p-6 text-nuit">
              <p className="font-display text-6xl leading-none">20</p>
              <p className="mt-2 font-bold">ambassadeurs maximum</p>
            </div>
            <div className="rounded-[2rem] bg-manche p-6">
              <p className="font-display text-6xl leading-none">10 €</p>
              <p className="mt-2 font-bold">la place vendue <span className="line-through opacity-70">12 €</span></p>
            </div>
          </div>
        </BlurFade>
      </div>
    </section>
  )
}

/** Popup avec tout le programme et le questionnaire. */
export function AmbassadeursModal() {
  const [open, setOpen] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const lastFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const onOpen = () => {
      lastFocus.current = document.activeElement as HTMLElement | null
      setOpen(true)
    }
    window.addEventListener(OPEN_EVENT, onOpen)
    if (window.location.hash === "#ambassadeurs") onOpen()
    return () => window.removeEventListener(OPEN_EVENT, onOpen)
  }, [])

  useEffect(() => {
    if (!open) return
    const html = document.documentElement
    const prev = html.style.overflow
    html.style.overflow = "hidden"
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    return () => {
      html.style.overflow = prev
      window.removeEventListener("keydown", onKey)
      lastFocus.current?.focus?.()
    }
  }, [open])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="ambassadeurs-modal"
          data-lenis-prevent
          className="fixed inset-0 z-[80] flex items-end justify-center bg-nuit/70 backdrop-blur-sm sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ambassadeurs-titre"
            className="relative max-h-[92vh] w-full max-w-6xl overflow-y-auto overscroll-contain rounded-t-[2rem] bg-nuit shadow-2xl ring-1 ring-white/10 sm:rounded-[2.5rem]"
            initial={{ y: 60, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
          >
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer"
              className="sticky top-4 z-10 float-right mr-4 mt-4 grid h-11 w-11 place-items-center rounded-full bg-white font-display text-2xl text-nuit shadow-[0_4px_0_#ff5a1f] transition hover:scale-105"
            >
              ×
            </button>
            <AmbassadeursContent />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
