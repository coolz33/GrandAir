import { cn } from "@/lib/utils"

/**
 * Bandes de vagues reprises du gobelet Grand Air :
 * ciel → crépuscule → nuit → ciel → manche (orange).
 */
export function CupWaves({ className, flip = false }: { className?: string; flip?: boolean }) {
  const wave = (y: number, amp: number) =>
    `M0 ${y} C 240 ${y - amp}, 480 ${y - amp}, 720 ${y} S 1200 ${y + amp}, 1440 ${y} V 320 H 0 Z`

  return (
    <svg
      viewBox="0 0 1440 320"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn("block w-full", flip && "rotate-180", className)}
    >
      <path d={wave(70, 55)} fill="#9bd8ff" />
      <path d={wave(105, 50)} fill="#ffb0d0" />
      <path d={wave(135, 48)} fill="#1b1650" />
      <path d={wave(160, 46)} fill="#9bd8ff" />
      <path d={wave(195, 44)} fill="#ff5a1f" />
    </svg>
  )
}
