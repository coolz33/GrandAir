import { cn } from "@/lib/utils"

/**
 * Pictogrammes de la signalétique Grand Air.
 * Même jeu d'icônes sur le site, le plan et les panneaux (tracés au trait, 24×24,
 * inspirés de Lucide — licence ISC).
 */

export type PictoName =
  | "accueil"
  | "wc"
  | "eau"
  | "pmr"
  | "secours"
  | "scene"
  | "marche"
  | "food"
  | "brunch"
  | "velo"
  | "tram"

export const PICTO_COLORS: Record<PictoName, { bg: string; fg: string }> = {
  accueil: { bg: "#ff5a1f", fg: "#ffffff" },
  wc: { bg: "#1b1650", fg: "#ffffff" },
  eau: { bg: "#9bd8ff", fg: "#1b1650" },
  pmr: { bg: "#14734a", fg: "#ffffff" },
  secours: { bg: "#ffffff", fg: "#14734a" },
  scene: { bg: "#1b1650", fg: "#ffb0d0" },
  marche: { bg: "#ffb0d0", fg: "#1b1650" },
  food: { bg: "#ffffff", fg: "#1b1650" },
  brunch: { bg: "#ffffff", fg: "#14734a" },
  velo: { bg: "#ffffff", fg: "#1b1650" },
  tram: { bg: "#ffffff", fg: "#1b1650" },
}

/** Tracés (contenu d'un <svg viewBox="0 0 24 24">). Réutilisable dans un <g> du plan. */
export function PictoPaths({ name }: { name: PictoName }) {
  switch (name) {
    case "accueil":
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 16v-5" />
          <path d="M12 8h.01" />
        </>
      )
    case "wc":
      return (
        <text x="12" y="16.5" textAnchor="middle" fontSize="11" fontWeight="800" fill="currentColor" stroke="none" fontFamily="'Atkinson Hyperlegible', sans-serif">
          WC
        </text>
      )
    case "eau":
      return <path d="M12 21.5a6.5 6.5 0 0 0 6.5-6.5c0-1.9-.9-3.6-2.8-5.1S12.4 6.2 12 3.5c-.4 2.6-1.8 4.9-3.7 6.4S5.5 13.1 5.5 15a6.5 6.5 0 0 0 6.5 6.5z" />
    case "pmr":
      return (
        <>
          <circle cx="16" cy="4" r="1" />
          <path d="m18 19 1-7-6 1" />
          <path d="m5 8 3-3 5.5 3-2.36 3.5" />
          <path d="M4.24 14.5a5 5 0 0 0 6.88 6" />
          <path d="M13.76 17.5a5 5 0 0 0-6.88-6" />
        </>
      )
    case "secours":
      return <path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z" fill="currentColor" strokeWidth={1.6} />
    case "scene":
      return (
        <>
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </>
      )
    case "marche":
      return (
        <>
          <path d="M3.5 21 14 3" />
          <path d="M20.5 21 10 3" />
          <path d="M15.5 21 12 15l-3.5 6" />
          <path d="M2 21h20" />
        </>
      )
    case "food":
      return (
        <>
          <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
          <path d="M7 2v20" />
          <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
        </>
      )
    case "brunch":
      return (
        <>
          <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
          <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
          <path d="M6 2v2" />
          <path d="M10 2v2" />
          <path d="M14 2v2" />
        </>
      )
    case "velo":
      return (
        <>
          <circle cx="5.5" cy="17.5" r="3.5" />
          <circle cx="18.5" cy="17.5" r="3.5" />
          <circle cx="15" cy="5" r="1" />
          <path d="M12 17.5V14l-3-3 4-3 2 3h2" />
        </>
      )
    case "tram":
      return (
        <>
          <rect width="16" height="16" x="4" y="3" rx="2" />
          <path d="M4 11h16" />
          <path d="M12 3v8" />
          <path d="m8 19-2 3" />
          <path d="m18 22-2-3" />
          <path d="M8 15h.01" />
          <path d="M16 15h.01" />
        </>
      )
  }
}

/** Pastille ronde colorée avec le pictogramme — l'unité de base de la signalétique. */
export function Picto({ name, size = 44, className, label }: { name: PictoName; size?: number; className?: string; label?: string }) {
  const c = PICTO_COLORS[name]
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("inline-grid shrink-0 place-items-center rounded-full ring-2 ring-nuit", className)}
      style={{ width: size, height: size, background: c.bg, color: c.fg }}
    >
      <svg
        viewBox="0 0 24 24"
        width={size * 0.56}
        height={size * 0.56}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <PictoPaths name={name} />
      </svg>
    </span>
  )
}
