import { useEffect, useRef, useState, type ReactNode } from "react"
import { AnimatePresence, motion } from "motion/react"

import { CONTACT_EMAIL } from "@/config"
import { cn } from "@/lib/utils"

/**
 * RGPD · politique de confidentialité (popup) + notes d'information courtes
 * affichées sous chaque formulaire qui collecte des données.
 */

const OPEN_EVENT = "ga:confidentialite"
export const openConfidentialite = () => window.dispatchEvent(new Event(OPEN_EVENT))

const contact = CONTACT_EMAIL || "l'adresse de contact de l'association (à compléter)"

/** Petit encart sous un formulaire : ce qu'on fait des données + lien vers la politique. */
export function RgpdNotice({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex gap-2 rounded-xl bg-ciel-pale/70 p-3 text-xs leading-relaxed text-nuit/75", className)}>
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" className="mt-0.5 shrink-0 text-nuit" aria-hidden="true">
        <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
      <p>
        {children}{" "}
        <button type="button" onClick={openConfidentialite} className="font-bold text-nuit underline decoration-manche decoration-2 underline-offset-2">
          Tes données et tes droits
        </button>
      </p>
    </div>
  )
}

const TRAITEMENTS = [
  {
    quoi: "Billetterie",
    donnees: "Nom, e-mail, nombre de billets, code ambassadeur, statut du paiement",
    pourquoi: "Gérer ta réservation, t'envoyer tes billets, contrôler l'entrée",
    base: "Contrat (ton achat)",
    duree: "1 an après le festival, puis anonymisées (montants gardés 10 ans pour la comptabilité). Commandes non payées : 30 jours.",
  },
  {
    quoi: "Paiement",
    donnees: "Données de carte bancaire",
    pourquoi: "Encaisser le billet",
    base: "Contrat",
    duree: "Traitées uniquement par Stripe : l'association ne voit jamais ta carte, seulement le montant et le statut.",
  },
  {
    quoi: "Newsletter",
    donnees: "E-mail",
    pourquoi: "T'envoyer les annonces du festival",
    base: "Ton consentement (case non cochée par défaut)",
    duree: "Jusqu'à ta désinscription, ou 3 ans sans ouverture.",
  },
  {
    quoi: "Candidature ambassadeur",
    donnees: "Prénom, nom, e-mail, tranche d'âge, ville, réseaux, motivation",
    pourquoi: "Étudier ta candidature, puis suivre tes ventes si tu es retenu·e",
    base: "Ton consentement",
    duree: "Non retenue : 6 mois après la réponse. Retenue : 1 an après le festival.",
  },
]

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h3 className="font-display text-2xl text-nuit">{title}</h3>
      <div className="mt-2 space-y-2 text-nuit/85">{children}</div>
    </section>
  )
}

/** Popup « Confidentialité & RGPD ». */
export function ConfidentialiteModal() {
  const [open, setOpen] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const lastFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const onOpen = () => {
      lastFocus.current = document.activeElement as HTMLElement | null
      setOpen(true)
    }
    window.addEventListener(OPEN_EVENT, onOpen)
    if (window.location.hash === "#confidentialite") onOpen()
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
          key="confidentialite"
          data-lenis-prevent
          className="fixed inset-0 z-[90] flex items-end justify-center bg-nuit/70 backdrop-blur-sm sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confidentialite-titre"
            className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto overscroll-contain rounded-t-[2rem] bg-white shadow-2xl sm:rounded-[2.5rem]"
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
              className="sticky top-4 z-10 float-right mr-4 mt-4 grid h-11 w-11 place-items-center rounded-full bg-nuit font-display text-2xl text-white shadow-[0_4px_0_#ff5a1f] transition hover:scale-105"
            >
              ×
            </button>

            <div className="px-6 pt-12 pb-10 sm:px-10">
              <p className="inline-block rounded-full bg-ciel px-4 py-1 text-sm font-bold uppercase tracking-wider text-nuit">RGPD</p>
              <h2 id="confidentialite-titre" className="mt-4 font-display text-4xl leading-tight text-nuit sm:text-5xl">
                Tes données, <span className="text-manche">on en prend soin.</span>
              </h2>
              <p className="mt-4 max-w-2xl text-lg text-nuit/80">
                On ne collecte que ce qui sert au festival, on ne vend rien à personne, et tu peux tout faire effacer.
              </p>

              {/* En bref */}
              <ul className="mt-6 grid gap-3 sm:grid-cols-3">
                {[
                  ["🍪", "Aucun cookie", "Ni pub, ni mesure d'audience, ni traceur."],
                  ["💳", "Carte jamais vue", "Le paiement passe uniquement par Stripe."],
                  ["✉️", "Newsletter au choix", "Seulement si tu coches la case."],
                ].map(([icon, t, d]) => (
                  <li key={t} className="rounded-2xl bg-ciel-pale p-4">
                    <p className="text-2xl" aria-hidden>{icon}</p>
                    <p className="mt-1 font-display text-lg text-nuit">{t}</p>
                    <p className="text-sm text-nuit/75">{d}</p>
                  </li>
                ))}
              </ul>

              <Section title="Qui est responsable ?">
                <p>
                  L'association <strong>Les Pieds sur Terre</strong> (Lyon), organisatrice du festival Grand Air. Contact pour toute question sur
                  tes données : <strong>{contact}</strong>.
                </p>
              </Section>

              <Section title="Ce qu'on collecte, pourquoi et combien de temps">
                <div className="-mx-2 overflow-x-auto px-2">
                  <table className="w-full min-w-[640px] border-separate border-spacing-y-2 text-left text-sm">
                    <thead>
                      <tr className="text-nuit">
                        <th className="px-3 py-1 font-display font-normal">Pour quoi</th>
                        <th className="px-3 py-1 font-display font-normal">Données</th>
                        <th className="px-3 py-1 font-display font-normal">Objectif</th>
                        <th className="px-3 py-1 font-display font-normal">Base légale</th>
                        <th className="px-3 py-1 font-display font-normal">Conservation</th>
                      </tr>
                    </thead>
                    <tbody>
                      {TRAITEMENTS.map((t) => (
                        <tr key={t.quoi} className="bg-ciel-pale/60 align-top">
                          <td className="rounded-l-xl px-3 py-2 font-bold text-nuit">{t.quoi}</td>
                          <td className="px-3 py-2">{t.donnees}</td>
                          <td className="px-3 py-2">{t.pourquoi}</td>
                          <td className="px-3 py-2">{t.base}</td>
                          <td className="rounded-r-xl px-3 py-2">{t.duree}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Section>

              <Section title="Qui y a accès ?">
                <p>Uniquement l'équipe de l'association. Tes données ne sont ni vendues, ni louées, ni cédées.</p>
                <p>Nos prestataires techniques, qui agissent pour notre compte :</p>
                <ul className="list-disc space-y-1 pl-6">
                  <li><strong>Supabase</strong> : hébergement de la base de données, serveurs situés dans l'Union européenne ;</li>
                  <li><strong>Stripe</strong> : paiement en ligne (Stripe Payments Europe, Irlande) ;</li>
                  <li><strong>GitHub Pages</strong> : hébergement du site.</li>
                </ul>
                <p>
                  Stripe et GitHub sont rattachés à des sociétés américaines : les éventuels transferts hors UE sont encadrés par le Data Privacy
                  Framework et des clauses contractuelles types de la Commission européenne.
                </p>
              </Section>

              <Section title="Cookies">
                <p>
                  Le site n'utilise <strong>aucun cookie</strong> publicitaire ou de mesure d'audience, et les polices sont hébergées sur le site
                  lui-même. Seule une mémoire temporaire du navigateur garde ton panier le temps du paiement ; elle s'efface à la fermeture de
                  l'onglet. La page de paiement Stripe utilise ses propres cookies, nécessaires à la sécurité du paiement.
                </p>
              </Section>

              <Section title="Tes droits">
                <p>
                  Tu peux à tout moment <strong>accéder</strong> à tes données, les <strong>corriger</strong>, les <strong>effacer</strong>,
                  t'<strong>opposer</strong> à leur utilisation, en <strong>limiter</strong> l'usage, les <strong>récupérer</strong> (portabilité)
                  et <strong>retirer ton consentement</strong> (newsletter, candidature).
                </p>
                <p>
                  Écris-nous à <strong>{contact}</strong> : on te répond sous un mois. Chaque newsletter contient aussi un lien de désinscription.
                </p>
                <p>
                  Si tu estimes que tes droits ne sont pas respectés, tu peux adresser une réclamation à la{" "}
                  <a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noreferrer" className="font-bold underline decoration-manche decoration-2 underline-offset-2">
                    CNIL
                  </a>
                  .
                </p>
              </Section>

              <Section title="Sécurité">
                <p>
                  Le site communique avec la base en connexion chiffrée (HTTPS). La base n'est pas lisible depuis le site : seule l'équipe y a accès,
                  avec un compte protégé. Les candidats de 16 et 17 ans peuvent consentir seuls (l'âge du consentement numérique est fixé à 15 ans en
                  France).
                </p>
              </Section>

              <p className="mt-10 border-t-2 border-dashed border-nuit/15 pt-4 text-xs text-nuit/60">Dernière mise à jour : décembre 2026.</p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
