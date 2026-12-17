import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react"
import type { Session } from "@supabase/supabase-js"

import { cn } from "@/lib/utils"
import { demoSource, liveDisponible, liveSource, supabase, type Source } from "./data"
import { Ambassadeurs, Candidatures, Commandes, Dashboard, Newsletter, Rgpd } from "./pages"
import { AdminCtx, Btn } from "./ui"

const ROUTES = [
  { id: "tableau", label: "Tableau de bord", icon: "◫" },
  { id: "commandes", label: "Commandes", icon: "🎟" },
  { id: "candidatures", label: "Candidatures", icon: "✍" },
  { id: "ambassadeurs", label: "Ambassadeurs", icon: "📣" },
  { id: "newsletter", label: "Newsletter", icon: "✉" },
  { id: "rgpd", label: "RGPD", icon: "🛡" },
] as const
type Route = (typeof ROUTES)[number]["id"]

const lireRoute = (): Route => {
  const r = window.location.hash.replace(/^#\/?/, "")
  return (ROUTES.find((x) => x.id === r)?.id ?? "tableau") as Route
}

function Logo({ className }: { className?: string }) {
  return <img src="img/logo-grand-air.png?v=4" alt="Grand Air" className={cn("h-auto", className)} />
}

/* ---------- Connexion ---------- */

function Connexion({ onDemo }: { onDemo: () => void }) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const login = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase().auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) setError("E-mail ou mot de passe incorrect.")
  }
  const reset = async () => {
    if (!email) return setError("Indique d'abord ton e-mail.")
    await supabase().auth.resetPasswordForEmail(email, { redirectTo: window.location.href.split("#")[0] })
    setInfo("Si ce compte existe, un lien de réinitialisation vient d'être envoyé.")
  }

  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-b from-[#7fcbff] to-ciel-pale px-5 py-10">
      <div className="w-full max-w-md rounded-[2rem] bg-white p-8 shadow-[0_10px_0_#1b1650]">
        <Logo className="w-32" />
        <h1 className="mt-6 font-display text-3xl text-nuit">Back office</h1>
        <p className="mt-1 text-nuit/70">Espace réservé à l'équipe de l'association Les Pieds sur Terre.</p>
        {liveDisponible ? (
          <form onSubmit={login} className="mt-6 space-y-3">
            <label className="block text-sm font-bold">
              E-mail
              <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border-2 border-nuit/15 px-4 py-2.5 font-normal outline-none focus:border-manche" />
            </label>
            <label className="block text-sm font-bold">
              Mot de passe
              <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-xl border-2 border-nuit/15 px-4 py-2.5 font-normal outline-none focus:border-manche" />
            </label>
            {error && <p role="alert" className="rounded-xl bg-[#fef3f2] px-3 py-2 text-sm text-[#b42318]">{error}</p>}
            {info && <p role="status" className="rounded-xl bg-ciel-pale px-3 py-2 text-sm">{info}</p>}
            <Btn type="submit" disabled={busy} className="w-full py-3 text-base">
              {busy ? "Connexion…" : "Se connecter"}
            </Btn>
            <button type="button" onClick={reset} className="w-full text-center text-sm font-bold text-nuit/70 underline decoration-ciel decoration-2 underline-offset-4">
              Mot de passe oublié
            </button>
          </form>
        ) : (
          <div className="mt-6 space-y-4">
            <p className="rounded-2xl bg-[#fff4e0] p-4 text-sm text-[#8a4b00]">
              La base de données n'est pas encore branchée (voir BASE-DE-DONNEES.md). Tu peux découvrir le back office avec des données fictives.
            </p>
            <Btn onClick={onDemo} className="w-full py-3 text-base">
              Entrer en mode démo
            </Btn>
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------- Application ---------- */

export function AdminApp() {
  const [session, setSession] = useState<Session | null>(null)
  const [membre, setMembre] = useState<boolean | null>(null)
  const [demo, setDemo] = useState(false)
  const [route, setRoute] = useState<Route>(lireRoute)
  const [version, setVersion] = useState(0)
  const [toast, setToast] = useState<{ msg: string; tone: "ok" | "err" } | null>(null)
  const [menu, setMenu] = useState(false)

  // Session Supabase
  useEffect(() => {
    if (!liveDisponible) return
    const sb = supabase()
    sb.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  // Appartient-il à l'équipe ?
  useEffect(() => {
    if (!session) return setMembre(null)
    supabase()
      .from("equipe")
      .select("user_id")
      .eq("user_id", session.user.id)
      .maybeSingle()
      .then(({ data }) => setMembre(!!data))
  }, [session])

  useEffect(() => {
    const on = () => setRoute(lireRoute())
    window.addEventListener("hashchange", on)
    return () => window.removeEventListener("hashchange", on)
  }, [])

  const src: Source | null = useMemo(() => (demo ? demoSource() : session && membre ? liveSource() : null), [demo, session, membre])
  const notify = useCallback((msg: string, tone: "ok" | "err" = "ok") => {
    setToast({ msg, tone })
    window.setTimeout(() => setToast((t) => (t?.msg === msg ? null : t)), 4500)
  }, [])
  const bump = useCallback(() => setVersion((v) => v + 1), [])
  const go = (r: string) => {
    window.location.hash = `/${r}`
    setMenu(false)
  }
  const deconnexion = async () => {
    if (demo) return setDemo(false)
    await supabase().auth.signOut()
  }

  if (!src) {
    if (session && membre === false)
      return (
        <div className="grid min-h-screen place-items-center bg-ciel-pale px-5">
          <div className="max-w-md rounded-[2rem] bg-white p-8 text-center shadow-[0_10px_0_#1b1650]">
            <h1 className="font-display text-3xl text-nuit">Accès refusé</h1>
            <p className="mt-2 text-nuit/70">Le compte {session.user.email} n'est pas membre de l'équipe Grand Air.</p>
            <Btn className="mt-6" onClick={deconnexion}>
              Se déconnecter
            </Btn>
          </div>
        </div>
      )
    if (session && membre === null) return <p className="py-20 text-center text-nuit/60">Vérification de l'accès…</p>
    return <Connexion onDemo={() => setDemo(true)} />
  }

  const Page = { commandes: Commandes, candidatures: Candidatures, ambassadeurs: Ambassadeurs, newsletter: Newsletter, rgpd: Rgpd }[route as Exclude<Route, "tableau">]

  return (
    <AdminCtx.Provider value={{ src, notify, version, bump }}>
      <div className="min-h-screen bg-[#f3f8fc] text-nuit lg:grid lg:grid-cols-[260px_1fr]">
        {/* Barre latérale */}
        <aside className={cn("fixed inset-y-0 left-0 z-40 w-[260px] -translate-x-full bg-nuit p-5 text-white transition lg:sticky lg:top-0 lg:h-screen lg:translate-x-0", menu && "translate-x-0")}>
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-white px-3 py-2">
              <Logo className="w-20" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-ciel">Back office</span>
          </div>
          <nav className="mt-8 space-y-1" aria-label="Back office">
            {ROUTES.map((r) => (
              <a
                key={r.id}
                href={`#/${r.id}`}
                onClick={() => setMenu(false)}
                aria-current={route === r.id ? "page" : undefined}
                className={cn("flex items-center gap-3 rounded-2xl px-4 py-2.5 font-bold transition", route === r.id ? "bg-white text-nuit" : "text-white/80 hover:bg-white/10 hover:text-white")}
              >
                <span aria-hidden className="w-5 text-center">{r.icon}</span>
                {r.label}
              </a>
            ))}
          </nav>
          <div className="absolute inset-x-5 bottom-5 space-y-3 text-sm">
            <a href="./" className="block text-white/70 underline decoration-white/30 underline-offset-4 hover:text-white">
              ← Voir le site public
            </a>
            <p className="truncate text-white/60">{demo ? "Mode démo" : session?.user.email}</p>
            <button type="button" onClick={deconnexion} className="w-full rounded-full bg-white/10 px-4 py-2 font-bold hover:bg-white/20">
              {demo ? "Quitter la démo" : "Se déconnecter"}
            </button>
          </div>
        </aside>
        {menu && <button type="button" aria-label="Fermer le menu" className="fixed inset-0 z-30 bg-nuit/40 lg:hidden" onClick={() => setMenu(false)} />}

        <div className="min-w-0">
          {/* Barre du haut (mobile) */}
          <header className="sticky top-0 z-20 flex items-center justify-between border-b border-nuit/10 bg-white/90 px-5 py-3 backdrop-blur lg:hidden">
            <Logo className="w-16" />
            <button type="button" onClick={() => setMenu(true)} className="rounded-full border-2 border-nuit px-4 py-1.5 text-sm font-bold">
              Menu
            </button>
          </header>
          {demo && (
            <div className="bg-[#fff4e0] px-5 py-2 text-center text-sm font-bold text-[#8a4b00]" role="status">
              Mode démo : données fictives, rien n'est enregistré.
            </div>
          )}
          <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
            {route === "tableau" ? <Dashboard go={go} /> : <Page />}
          </main>
        </div>
      </div>

      {toast && (
        <div
          role={toast.tone === "err" ? "alert" : "status"}
          className={cn("fixed bottom-5 left-1/2 z-[60] max-w-[90vw] -translate-x-1/2 rounded-full px-5 py-3 text-sm font-bold shadow-lg", toast.tone === "ok" ? "bg-nuit text-white" : "bg-[#b42318] text-white")}
        >
          {toast.msg}
        </div>
      )}
    </AdminCtx.Provider>
  )
}
