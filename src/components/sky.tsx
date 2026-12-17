import type { CSSProperties } from "react"

/**
 * Ciel animé de la page d'accueil : petits nuages blancs qui dérivent
 * de gauche à droite en flottant légèrement. Pur CSS (transform), décoratif,
 * figé si l'utilisateur a demandé de réduire les animations.
 */

type Cloud = { top: string; scale: number; duration: number; delay: number; opacity: number }

const CLOUDS: Cloud[] = [
  { top: "8%", scale: 1, duration: 48, delay: -6, opacity: 0.95 },
  { top: "22%", scale: 0.6, duration: 36, delay: -20, opacity: 0.8 },
  { top: "38%", scale: 0.85, duration: 58, delay: -40, opacity: 0.9 },
  { top: "14%", scale: 0.45, duration: 30, delay: -12, opacity: 0.7 },
  { top: "55%", scale: 0.7, duration: 52, delay: -2, opacity: 0.85 },
  { top: "68%", scale: 0.5, duration: 40, delay: -28, opacity: 0.75 },
  { top: "4%", scale: 0.7, duration: 44, delay: -33, opacity: 0.85 },
]

function CloudShape() {
  return (
    <svg viewBox="0 0 200 90" width="200" height="90" aria-hidden="true">
      <g fill="#ffffff">
        <ellipse cx="100" cy="62" rx="92" ry="26" />
        <circle cx="70" cy="44" r="30" />
        <circle cx="112" cy="34" r="34" />
        <circle cx="146" cy="52" r="22" />
      </g>
    </svg>
  )
}

export function Sky() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {CLOUDS.map((c, i) => (
        <div
          key={i}
          className="ga-cloud absolute left-0"
          style={
            {
              top: c.top,
              opacity: c.opacity,
              "--s": c.scale,
              animationDuration: `${c.duration}s`,
              animationDelay: `${c.delay}s`,
            } as CSSProperties
          }
        >
          <div className="ga-cloud-bob" style={{ animationDelay: `${c.delay / 3}s` }}>
            <CloudShape />
          </div>
        </div>
      ))}
    </div>
  )
}
