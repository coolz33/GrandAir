import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react"

import { cn } from "@/lib/utils"
import type { Source, StatutCandidature, StatutCommande } from "./data"

/* ---------- Contexte : source de données + notifications ---------- */

type Ctx = { src: Source; notify: (msg: string, tone?: "ok" | "err") => void; version: number; bump: () => void }
export const AdminCtx = createContext<Ctx | null>(null)
export const useAdmin = () => useContext(AdminCtx)!

/** Charge une liste depuis la source et la recharge après chaque action. */
export function useLoad<T>(fn: (s: Source) => Promise<T>) {
  const { src, version, notify } = useAdmin()
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fnRef = useRef(fn)
  fnRef.current = fn
  useEffect(() => {
    let alive = true
    fnRef
      .current(src)
      .then((d) => alive && (setData(d), setError(null)))
      .catch((e: Error) => {
        if (!alive) return
        setError(e.message)
        notify(e.message, "err")
      })
    return () => {
      alive = false
    }
  }, [src, version, notify])
  return { data, error }
}

/** Exécute une action, affiche le résultat, recharge les données. */
export function useAction() {
  const { notify, bump } = useAdmin()
  const [busy, setBusy] = useState(false)
  const run = useCallback(
    async (fn: () => Promise<unknown>, ok: string) => {
      setBusy(true)
      try {
        await fn()
        notify(ok, "ok")
        bump()
        return true
      } catch (e) {
        notify((e as Error).message, "err")
        return false
      } finally {
        setBusy(false)
      }
    },
    [notify, bump],
  )
  return { run, busy }
}

/* ---------- Éléments ---------- */

export function PageTitle({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl text-nuit sm:text-4xl">{title}</h1>
        {sub && <p className="mt-1 text-nuit/70">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Btn({
  children,
  onClick,
  tone = "primary",
  disabled,
  type = "button",
  className,
}: {
  children: ReactNode
  onClick?: () => void
  tone?: "primary" | "ghost" | "danger" | "ok"
  disabled?: boolean
  type?: "button" | "submit"
  className?: string
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-40",
        tone === "primary" && "bg-manche text-white shadow-[0_3px_0_#1b1650] hover:-translate-y-0.5",
        tone === "ok" && "bg-parc text-white hover:-translate-y-0.5",
        tone === "danger" && "bg-white text-[#b42318] ring-2 ring-[#b42318]/40 hover:bg-[#fef3f2]",
        tone === "ghost" && "bg-white text-nuit ring-2 ring-nuit/15 hover:ring-nuit/40",
        className,
      )}
    >
      {children}
    </button>
  )
}

const STATUT_CMD: Record<StatutCommande, { label: string; cls: string; icon: string }> = {
  payee: { label: "Payée", cls: "bg-[#e7f5ee] text-[#0e5c39]", icon: "✓" },
  en_attente: { label: "En attente", cls: "bg-[#fff4e0] text-[#8a4b00]", icon: "◷" },
  annulee: { label: "Annulée", cls: "bg-[#eef0f4] text-[#4b5165]", icon: "✕" },
  remboursee: { label: "Remboursée", cls: "bg-[#fde7f0] text-[#8a1f4f]", icon: "↺" },
}
const STATUT_CAND: Record<StatutCandidature, { label: string; cls: string; icon: string }> = {
  a_etudier: { label: "À étudier", cls: "bg-[#fff4e0] text-[#8a4b00]", icon: "◷" },
  validee: { label: "Validée", cls: "bg-[#e7f5ee] text-[#0e5c39]", icon: "✓" },
  refusee: { label: "Refusée", cls: "bg-[#eef0f4] text-[#4b5165]", icon: "✕" },
}
export function StatutBadge({ statut }: { statut: StatutCommande | StatutCandidature }) {
  const s = (STATUT_CMD as Record<string, { label: string; cls: string; icon: string }>)[statut] ?? STATUT_CAND[statut as StatutCandidature]
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold", s.cls)}>
      <span aria-hidden>{s.icon}</span>
      {s.label}
    </span>
  )
}
export const STATUTS_COMMANDE = Object.entries(STATUT_CMD).map(([k, v]) => ({ id: k as StatutCommande, label: v.label }))

export function Stat({ label, value, note, accent }: { label: string; value: ReactNode; note?: ReactNode; accent?: boolean }) {
  return (
    <div className={cn("rounded-3xl p-5 ring-1", accent ? "bg-nuit text-white ring-nuit" : "bg-white text-nuit ring-nuit/10")}>
      <p className={cn("text-sm font-bold", accent ? "text-ciel" : "text-nuit/60")}>{label}</p>
      <p className="mt-2 font-display text-4xl leading-none tabular-nums">{value}</p>
      {note && <p className={cn("mt-2 text-sm", accent ? "text-white/75" : "text-nuit/60")}>{note}</p>}
    </div>
  )
}

/** Jauge simple (ex. ambassadeurs actifs sur 20). */
export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = Math.min(100, (value / max) * 100)
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-bold">{label}</span>
        <span className="tabular-nums text-nuit/70">
          {value} / {max}
        </span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-ciel-pale" role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}>
        <div className="h-full rounded-full bg-manche" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-3xl bg-white p-5 ring-1 ring-nuit/10 sm:p-6", className)}>{children}</div>
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="relative block w-full sm:w-72">
      <span className="sr-only">{placeholder}</span>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-nuit/40" aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-full border-2 border-nuit/15 bg-white py-2 pl-10 pr-4 text-sm outline-none focus:border-manche"
      />
    </label>
  )
}

export function Chips<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { id: T; label: string; n?: number }[] }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-sm font-bold transition",
            value === o.id ? "bg-nuit text-white" : "bg-white text-nuit ring-1 ring-nuit/15 hover:ring-nuit/40",
          )}
        >
          {o.label}
          {o.n != null && <span className={cn("ml-1.5 tabular-nums", value === o.id ? "text-ciel" : "text-nuit/50")}>{o.n}</span>}
        </button>
      ))}
    </div>
  )
}

/** Tableau avec défilement horizontal sur petit écran. */
export function Table({ head, children, empty }: { head: ReactNode[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-3xl bg-white ring-1 ring-nuit/10">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-nuit/10 text-xs uppercase tracking-wider text-nuit/55">
          <tr>
            {head.map((h, i) => (
              <th key={i} className="whitespace-nowrap px-4 py-3 font-bold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-nuit/5">{children}</tbody>
      </table>
      {empty && <p className="px-4 py-10 text-center text-nuit/60">Aucun résultat.</p>}
    </div>
  )
}

/** Panneau latéral de détail. */
export function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", k)
    return () => window.removeEventListener("keydown", k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-nuit/40 backdrop-blur-[2px]" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <aside role="dialog" aria-modal="true" className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-[#f7fbfe] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-nuit/10 bg-white px-6 py-4">
          <div className="font-display text-2xl text-nuit">{title}</div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-nuit font-display text-xl text-white">
            ×
          </button>
        </div>
        <div className="space-y-5 p-6">{children}</div>
      </aside>
    </div>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wider text-nuit/50">{label}</p>
      <div className="mt-1 text-nuit">{children}</div>
    </div>
  )
}

export function Loading() {
  return <p className="py-16 text-center text-nuit/60">Chargement…</p>
}
