import { useState } from "react"

import { BlurFade } from "@/components/ui/blur-fade"
import { Picto, PICTO_COLORS, PictoPaths, type PictoName } from "@/components/pictos"
import { cn } from "@/lib/utils"

/**
 * Plan du site (indicatif) : zones du festival + services
 * (accueil, toilettes, points d'eau, accès PMR).
 * Emplacements à confirmer avec l'organisation et la ville.
 */

type Category = "accueil" | "secours" | "wc" | "eau" | "pmr"

const FILTERS: { id: Category | "tout"; label: string }[] = [
  { id: "tout", label: "Tout voir" },
  { id: "accueil", label: "Accueil" },
  { id: "secours", label: "Secours" },
  { id: "wc", label: "Toilettes" },
  { id: "eau", label: "Points d'eau" },
  { id: "pmr", label: "Accès PMR" },
]

type Pin = { n: number; cat: Category; x: number; y: number; label: string; detail: string }

const PINS: Pin[] = [
  { n: 1, cat: "accueil", x: 470, y: 612, label: "Accueil", detail: "Juste après l'entrée principale · infos, objets trouvés, consigne des gobelets" },
  { n: 10, cat: "secours", x: 398, y: 578, label: "Poste de secours", detail: "Les 2 jours, soirée comprise · secouristes agréés, avec la mairie" },
  { n: 2, cat: "wc", x: 232, y: 262, label: "Toilettes Brunch", detail: "Près des tables de pique-nique et de l'espace brunch · cabine PMR" },
  { n: 3, cat: "wc", x: 655, y: 428, label: "Toilettes centrales", detail: "Entre les food trucks et le marché · cabine PMR" },
  { n: 4, cat: "wc", x: 968, y: 330, label: "Toilettes Scène", detail: "À droite de la scène, accès par l'allée stabilisée" },
  { n: 5, cat: "eau", x: 875, y: 600, label: "Point d'eau Marché", detail: "Eau potable gratuite — remplis ta gourde ou ton gobelet" },
  { n: 6, cat: "eau", x: 585, y: 300, label: "Point d'eau Scène", detail: "À l'entrée de l'espace concert, ouvert jusqu'à la fin des concerts" },
  { n: 7, cat: "eau", x: 530, y: 625, label: "Point d'eau Accueil", detail: "Juste après l'entrée principale" },
  { n: 8, cat: "pmr", x: 840, y: 662, label: "Entrée PMR", detail: "Entrée de plain-pied côté droit + dépose-minute, accueil dédié" },
  { n: 9, cat: "pmr", x: 905, y: 238, label: "Plateforme PMR", detail: "Plateforme surélevée face à la scène, pour profiter des concerts hors de la foule" },
]

/** Stand de marché (petite tente). */
function Stall({ x, y, roof }: { x: number; y: number; roof: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={2} y={10} width={30} height={16} rx={2} fill="#ffffff" stroke="#1b1650" strokeWidth={2} />
      <path d="M0 12 L4 0 H30 L34 12 Z" fill={roof} stroke="#1b1650" strokeWidth={2} strokeLinejoin="round" />
      <path d="M11 0 L9 12 M19 0 L19 12 M27 0 L29 12" stroke="#ffffff" strokeWidth={2} opacity={0.8} />
    </g>
  )
}

/** Food truck. */
function Truck({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={4} width={44} height={24} rx={5} fill={color} stroke="#1b1650" strokeWidth={2.5} />
      <path d="M44 12 H54 L60 20 V28 H44 Z" fill="#ffffff" stroke="#1b1650" strokeWidth={2.5} strokeLinejoin="round" />
      <rect x={6} y={9} width={22} height={9} rx={2} fill="#ffffff" stroke="#1b1650" strokeWidth={2} />
      <path d="M4 4 L8 -2 H36 L40 4" fill="#ffb0d0" stroke="#1b1650" strokeWidth={2} strokeLinejoin="round" />
      <circle cx={12} cy={30} r={5} fill="#1b1650" />
      <circle cx={50} cy={30} r={5} fill="#1b1650" />
    </g>
  )
}

/** Étiquette de zone (pastille avec picto). */
function Label({ x, y, title, sub, icon, bg = "#ffffff", fg = "#1b1650", w }: {
  x: number; y: number; title: string; sub?: string; icon: PictoName; bg?: string; fg?: string; w: number
}) {
  const h = sub ? 52 : 38
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} rx={h / 2} fill={bg} stroke="#1b1650" strokeWidth={3} />
      <g transform={`translate(12 ${h / 2 - 11}) scale(0.92)`} fill="none" stroke={fg} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" style={{ color: fg }}>
        <PictoPaths name={icon} />
      </g>
      <text x={44} y={sub ? 23 : 25} fill={fg} fontFamily="'Bagel Fat One', sans-serif" fontSize={17}>{title}</text>
      {sub && <text x={44} y={41} fill={fg} fontFamily="'Atkinson Hyperlegible', sans-serif" fontWeight={700} fontSize={12} opacity={0.85}>{sub}</text>}
    </g>
  )
}

export function SiteMap() {
  const [filter, setFilter] = useState<Category | "tout">("tout")
  const active = (c: Category) => filter === "tout" || filter === c

  return (
    <div id="plan" className="scroll-mt-24">
      <BlurFade inView>
        <h3 className="font-display text-3xl text-nuit sm:text-4xl">Le plan du site</h3>
        <p className="mt-2 max-w-2xl text-lg text-nuit/70">
          Accueil, poste de secours, toilettes, points d'eau et accès PMR : tout est repéré avec les mêmes pictos que sur les panneaux du parc.
        </p>
      </BlurFade>

      {/* Filtres */}
      <div role="group" aria-label="Filtrer le plan" className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            aria-pressed={filter === f.id}
            className={cn(
              "flex items-center gap-2 rounded-full border-2 border-nuit px-4 py-2 text-sm font-bold transition",
              filter === f.id ? "bg-nuit text-white" : "bg-white text-nuit hover:bg-ciel-pale"
            )}
          >
            {f.id !== "tout" && <Picto name={f.id} size={22} className="ring-1" />}
            {f.label}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-6">
        {/* Carte */}
        <figure className="overflow-hidden rounded-[2rem] border-4 border-nuit bg-ciel-pale shadow-[0_10px_0_#1b1650]">
          <div className="overflow-x-auto overscroll-x-contain" tabIndex={0} aria-label="Plan du site, faire défiler horizontalement sur mobile">
          <svg viewBox="0 0 1000 750" className="block h-auto w-full min-w-[680px]" role="img" aria-labelledby="plan-titre plan-desc">
            <title id="plan-titre">Plan du festival Grand Air dans le parc</title>
            <desc id="plan-desc">
              Le parc vu de dessus. Entrée principale en bas au centre, avec l'arrêt de tram à gauche et le parking vélo à droite ; l'accueil est juste après l'entrée. Étang à gauche, espace brunch et ateliers près des tables de pique-nique à gauche, stands d'associations sous les fanions, food trucks au centre, marché des créateurs en bas à droite, grande scène en haut à droite. Entrée PMR en bas à droite, reliée par l'allée stabilisée à la plateforme PMR face à la scène. Trois blocs de toilettes et trois points d'eau.
            </desc>

            {/* Illustration du parc (fond) */}
            <image href="img/plan-parc.jpg" x={0} y={0} width={1000} height={750} preserveAspectRatio="xMidYMid slice" />
            <text x={296} y={372} textAnchor="middle" fill="#1b1650" opacity={0.55} fontFamily="'Atkinson Hyperlegible', sans-serif" fontWeight={800} fontSize={13}>Étang</text>

            {/* Cheminement PMR (sol stabilisé, sans marche) */}
            <path
              d="M850 700 C858 610 872 520 888 440 S925 290 940 205"
              stroke="#14734a"
              strokeWidth={8}
              strokeDasharray="2 15"
              strokeLinecap="round"
              fill="none"
              opacity={active("pmr") ? 1 : 0.15}
            />

            {/* Stands d'associations (sous les fanions) */}
            {[[478, 205, "#9bd8ff"], [518, 212, "#14734a"], [558, 220, "#9bd8ff"]].map(([x, y, c], i) => (
              <Stall key={"a" + i} x={x as number} y={y as number} roof={c as string} />
            ))}
            {/* Marché des créateurs */}
            {[[668, 478], [708, 482], [748, 490], [788, 500], [662, 530], [702, 536], [742, 544], [800, 556], [690, 590], [740, 600]].map(([x, y], i) => (
              <Stall key={"m" + i} x={x} y={y} roof={i % 2 ? "#ff5a1f" : "#ffb0d0"} />
            ))}
            {/* Food trucks */}
            <Truck x={418} y={396} color="#ff5a1f" />
            <Truck x={86} y={352} color="#9bd8ff" />
            <Truck x={286} y={470} color="#ffb0d0" />
            {/* Tente brunch & ateliers */}
            <g transform="translate(118 440)">
              <path d="M0 34 L30 0 L60 34 Z" fill="#ffb0d0" stroke="#1b1650" strokeWidth={2.5} strokeLinejoin="round" />
              <rect x={6} y={34} width={48} height={22} fill="#ffffff" stroke="#1b1650" strokeWidth={2.5} />
              <path d="M30 0 V56" stroke="#1b1650" strokeWidth={2} />
            </g>

            {/* Étiquettes des zones */}
            <Label x={560} y={40} w={180} title="Grande scène" sub="Sam. 19h – 1h" icon="scene" bg="#1b1650" fg="#ffffff" />
            <Label x={440} y={140} w={176} title="Associations" sub="Sam. 14h – 19h" icon="marche" />
            <Label x={690} y={420} w={176} title="Marché" sub="30 créateurs" icon="marche" bg="#ffb0d0" />
            <Label x={372} y={472} w={196} title="Food trucks" sub="& pique-nique" icon="food" />
            <Label x={30} y={510} w={196} title="Brunch & ateliers" sub="Dimanche 10h – 19h" icon="brunch" bg="#9bd8ff" />

            {/* Entrées & accès (dans la rue) */}
            <Label x={230} y={706} w={104} title="Tram" icon="tram" />
            <Label x={392} y={706} w={128} title="Entrée" icon="accueil" bg="#ff5a1f" fg="#ffffff" />
            <Label x={556} y={706} w={150} title="Parking vélo" icon="velo" />
            <Label x={760} y={706} w={150} title="Entrée PMR" icon="pmr" bg="#14734a" fg="#ffffff" />

            {/* Nord */}
            <g transform="translate(46 46)">
              <circle r={24} fill="#ffffff" stroke="#1b1650" strokeWidth={3} />
              <path d="M0 -15 L7 6 L0 2 L-7 6 Z" fill="#ff5a1f" />
              <text y={20} textAnchor="middle" fill="#1b1650" fontFamily="'Atkinson Hyperlegible', sans-serif" fontWeight={800} fontSize={10}>N</text>
            </g>

            {/* Repères numérotés */}
            {PINS.map((p) => {
              const c = PICTO_COLORS[p.cat]
              const on = active(p.cat)
              return (
                <g key={p.n} transform={`translate(${p.x} ${p.y})`} opacity={on ? 1 : 0.15} style={{ transition: "opacity .3s" }}>
                  <title>{`${p.n}. ${p.label} — ${p.detail}`}</title>
                  {on && filter !== "tout" && <circle r={34} fill={c.bg} opacity={0.35} />}
                  <circle r={24} fill={c.bg} stroke="#1b1650" strokeWidth={4} />
                  <g transform="translate(-12 -12)" fill="none" stroke={c.fg} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" style={{ color: c.fg }}>
                    <PictoPaths name={p.cat} />
                  </g>
                  <circle cx={19} cy={-19} r={11} fill="#ffffff" stroke="#1b1650" strokeWidth={3} />
                  <text x={19} y={-14} textAnchor="middle" fill="#1b1650" fontFamily="'Atkinson Hyperlegible', sans-serif" fontWeight={800} fontSize={13}>
                    {p.n}
                  </text>
                </g>
              )
            })}
          </svg>
          </div>
          <p className="border-t-4 border-nuit bg-crepuscule/50 px-5 py-2 text-xs font-bold sm:hidden">← Fais glisser le plan pour l'explorer →</p>
          <figcaption className="border-t-4 border-nuit bg-white px-5 py-3 text-xs text-nuit/70">
            Plan illustré pour la maquette — emplacements définitifs à confirmer avec l'organisation. Les pointillés verts indiquent le cheminement PMR (sol stabilisé, sans marche).
          </figcaption>
        </figure>

        {/* Légende */}
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Légende du plan">
          {[...PINS].sort((a, b) => a.n - b.n).filter((p) => active(p.cat)).map((p) => (
            <li key={p.n} className="flex items-start gap-3 rounded-2xl bg-white p-3 ring-2 ring-nuit/10">
              <span className="relative">
                <Picto name={p.cat} size={40} />
                <span className="absolute -top-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-full bg-white text-[11px] font-extrabold ring-2 ring-nuit">
                  {p.n}
                </span>
              </span>
              <span>
                <span className="block font-display text-lg leading-tight">{p.label}</span>
                <span className="block text-sm text-nuit/75">{p.detail}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
