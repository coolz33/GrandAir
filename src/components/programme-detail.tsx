import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"

import { Picto, type PictoName } from "@/components/pictos"
import { cn } from "@/lib/utils"

/**
 * Programme heure par heure (onglets Samedi / Dimanche).
 * Grandes lignes issues du brief ; le découpage horaire et les noms d'artistes
 * sont des propositions à confirmer avec l'organisation.
 */

type Item = { time: string; title: string; text: string; place: string; picto: PictoName; paid?: boolean; highlight?: boolean }

const DAYS: { id: string; label: string; date: string; tone: string; items: Item[] }[] = [
  {
    id: "samedi",
    label: "Samedi",
    date: "29 mai · 14h – 1h",
    tone: "bg-nuit text-white",
    items: [
      { time: "14h", title: "Ouverture du parc", text: "Le marché, les stands et les food trucks ouvrent. Entrée libre.", place: "Entrée principale", picto: "accueil" },
      { time: "14h – 19h", title: "Marché de 30 créateurs", text: "Artisanat, illustration, céramique, textile, seconde main : des créateurs de la région.", place: "Marché", picto: "marche" },
      { time: "14h – 19h", title: "Stands d'associations", text: "Environnement, culture, vie de quartier : venez rencontrer les assos lyonnaises.", place: "Marché", picto: "marche" },
      { time: "14h – 1h", title: "Food trucks locaux", text: "Cuisine de rue, options végé, boissons fraîches — gobelet consigné.", place: "Food trucks", picto: "food" },
      { time: "19h", title: "Ouverture de la soirée concerts", text: "Accès à la grande scène avec billet (12 € en prévente, 15 € sur place).", place: "Grande scène", picto: "scene", paid: true },
      { time: "19h30", title: "Groupe lyonnais n°1 · pop", text: "On commence en douceur, pendant la golden hour.", place: "Grande scène", picto: "scene", paid: true },
      { time: "20h30", title: "Groupe lyonnais n°2 · folk-rock", text: "Le soleil se couche sur le parc.", place: "Grande scène", picto: "scene", paid: true, highlight: true },
      { time: "21h30", title: "Groupe lyonnais n°3 · rap", text: "Le public monte en température.", place: "Grande scène", picto: "scene", paid: true },
      { time: "22h45", title: "Groupe lyonnais n°4 · électro-pop", text: "Lumières, écrans et ambiance festival.", place: "Grande scène", picto: "scene", paid: true },
      { time: "0h – 1h", title: "Groupe lyonnais n°5 · électro", text: "Le set de clôture pour finir la nuit.", place: "Grande scène", picto: "scene", paid: true },
    ],
  },
  {
    id: "dimanche",
    label: "Dimanche",
    date: "30 mai · 10h – 19h",
    tone: "bg-parc text-white",
    items: [
      { time: "10h", title: "Ouverture & brunch", text: "Brunch local et de saison sous les arbres, pour bien démarrer la journée.", place: "Brunch & ateliers", picto: "brunch" },
      { time: "10h30 – 18h", title: "Ateliers enfants", text: "Tissage, modelage d'argile, peinture… En continu, gratuits, encadrés par des animateurs.", place: "Brunch & ateliers", picto: "brunch", highlight: true },
      { time: "11h – 19h", title: "Marché & food trucks", text: "Les créateurs et les food trucks reviennent pour la journée.", place: "Marché · Food trucks", picto: "marche" },
      { time: "14h – 18h", title: "Scène ouverte", text: "Musique, danse, slam : inscriptions sur place à l'accueil.", place: "Grande scène", picto: "scene" },
      { time: "18h30", title: "Clôture du festival", text: "On se dit à l'année prochaine — pensez à rendre votre gobelet !", place: "Grande scène", picto: "accueil" },
    ],
  },
]

export function ProgrammeDetail() {
  const [day, setDay] = useState(DAYS[0].id)
  const current = DAYS.find((d) => d.id === day)!

  return (
    <div className="mt-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 className="font-display text-3xl text-nuit sm:text-4xl">Le programme heure par heure</h3>
          <p className="mt-2 text-nuit/70">Horaires indicatifs — les noms des groupes seront annoncés prochainement.</p>
        </div>
        <div role="tablist" aria-label="Choisir le jour" className="flex rounded-full border-2 border-nuit bg-white p-1">
          {DAYS.map((d) => (
            <button
              key={d.id}
              role="tab"
              type="button"
              aria-selected={day === d.id}
              aria-controls={`prog-${d.id}`}
              onClick={() => setDay(d.id)}
              className={cn(
                "rounded-full px-5 py-2 font-display text-lg transition",
                day === d.id ? d.tone : "text-nuit hover:bg-ciel-pale"
              )}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.ol
          key={current.id}
          id={`prog-${current.id}`}
          role="tabpanel"
          aria-label={`Programme du ${current.label.toLowerCase()} ${current.date}`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.3 }}
          className="relative mt-8 space-y-3 before:absolute before:top-2 before:bottom-2 before:left-[22px] before:w-1 before:rounded-full before:bg-ciel sm:before:left-[162px]"
        >
          {current.items.map((it, i) => (
            <motion.li
              key={it.time + it.title}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.04 * i }}
              className="relative grid grid-cols-[56px_1fr] items-start gap-4 sm:grid-cols-[124px_56px_1fr]"
            >
              <span className="hidden whitespace-nowrap pt-3 text-right font-display text-lg text-nuit sm:block">{it.time}</span>
              <span className="relative z-10 pt-1">
                <Picto name={it.picto} size={48} />
              </span>
              <div
                className={cn(
                  "rounded-2xl border-2 p-4 transition hover:-translate-y-0.5",
                  it.highlight ? "border-manche bg-[#fff1ea]" : "border-nuit/10 bg-white"
                )}
              >
                <p className="font-display text-lg text-manche sm:hidden">{it.time}</p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display text-xl text-nuit">{it.title}</p>
                  <span className="flex flex-wrap items-center gap-2">
                    {it.highlight && (
                      <span className="rounded-full bg-nuit px-3 py-0.5 text-xs font-bold text-white">★ Temps fort</span>
                    )}
                    <span className={cn("rounded-full px-3 py-0.5 text-xs font-bold", it.paid ? "bg-manche text-white" : "bg-ciel-pale text-nuit")}>
                      {it.paid ? "Billet soirée" : "Gratuit"}
                    </span>
                  </span>
                </div>
                <p className="mt-1 text-nuit/80">{it.text}</p>
                <a href="#plan" className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-nuit/70 underline decoration-ciel decoration-2 underline-offset-4 hover:text-manche">
                  📍 {it.place}
                </a>
              </div>
            </motion.li>
          ))}
        </motion.ol>
      </AnimatePresence>
    </div>
  )
}
