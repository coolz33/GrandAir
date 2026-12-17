import { createClient, type SupabaseClient } from "@supabase/supabase-js"

import { SUPABASE_KEY, SUPABASE_URL } from "@/config"

/**
 * Couche de données du back office.
 * - « live » : Supabase (connexion de l'équipe obligatoire, voir supabase/backoffice.sql)
 * - « demo » : données fictives en mémoire, pour présenter le back office sans base
 */

export type StatutCommande = "en_attente" | "payee" | "annulee" | "remboursee"
export type StatutCandidature = "a_etudier" | "validee" | "refusee"

export type Commande = {
  id: string
  reference: string
  created_at: string
  nom: string
  email: string
  quantite: number
  prix_unitaire: number
  montant_total: number
  code_ambassadeur: string | null
  newsletter: boolean
  statut: StatutCommande
  montant_paye: number | null
  payee_at: string | null
}

export type Candidature = {
  id: string
  created_at: string
  prenom: string
  nom: string
  email: string
  tranche_age: string
  ville: string
  reseaux: string[]
  compte: string
  audience: string
  motivation: string
  plan_action: string
  engagements: string[]
  statut: StatutCandidature
  code_attribue: string | null
  decision_at: string | null
}

export type Ambassadeur = {
  code: string
  prenom: string
  nom: string
  email: string
  actif: boolean
  created_at: string
  places_vendues: number
  chiffre_affaires: number
}

export type Abonne = { id: string; email: string; source: string; consentement_at: string; desinscrit_at: string | null }

export type Effacement = Record<string, number>

export interface Source {
  mode: "live" | "demo"
  commandes(): Promise<Commande[]>
  setStatutCommande(id: string, statut: StatutCommande): Promise<void>
  candidatures(): Promise<Candidature[]>
  validerCandidature(id: string, code: string): Promise<void>
  refuserCandidature(id: string): Promise<void>
  ambassadeurs(): Promise<Ambassadeur[]>
  ajouterAmbassadeur(a: { code: string; prenom: string; nom: string; email: string }): Promise<void>
  setAmbassadeurActif(code: string, actif: boolean): Promise<void>
  newsletter(): Promise<Abonne[]>
  desinscrire(id: string): Promise<void>
  donneesPersonne(email: string): Promise<unknown>
  effacerPersonne(email: string): Promise<Effacement>
  purger(): Promise<void>
}

export const MAX_AMBASSADEURS = 20

/** « Camille-Anaïs » → « GA-CAMILLEANAIS » */
export function codeDepuisPrenom(prenom: string) {
  const base = prenom.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 12)
  return `GA-${base || "AMBASSADEUR"}`
}
export const codeValide = (c: string) => /^GA-[A-Z0-9]{3,12}$/.test(c)

/* =============================================================================
 * Supabase
 * ========================================================================== */

export const liveDisponible = SUPABASE_URL.length > 0 && SUPABASE_KEY.length > 0
let client: SupabaseClient | null = null
export function supabase() {
  if (!client) client = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, storageKey: "ga27-backoffice" } })
  return client
}

function check<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message)
  return r.data
}

export function liveSource(): Source {
  const db = supabase()
  return {
    mode: "live",
    async commandes() {
      return check(await db.from("commandes").select("*").order("created_at", { ascending: false })) as Commande[]
    },
    async setStatutCommande(id, statut) {
      check(await db.from("commandes").update({ statut }).eq("id", id))
    },
    async candidatures() {
      return check(await db.from("candidatures").select("*").order("created_at", { ascending: false })) as Candidature[]
    },
    async validerCandidature(id, code) {
      check(await db.rpc("valider_candidature", { p_id: id, p_code: code }))
    },
    async refuserCandidature(id) {
      check(await db.rpc("refuser_candidature", { p_id: id }))
    },
    async ambassadeurs() {
      const [amb, cl] = await Promise.all([
        db.from("ambassadeurs").select("*").order("created_at"),
        db.from("classement_ambassadeurs").select("code, places_vendues, chiffre_affaires"),
      ])
      const stats = new Map((check(cl) as { code: string; places_vendues: number; chiffre_affaires: number }[]).map((s) => [s.code, s]))
      return (check(amb) as Omit<Ambassadeur, "places_vendues" | "chiffre_affaires">[]).map((a) => ({
        ...a,
        places_vendues: Number(stats.get(a.code)?.places_vendues ?? 0),
        chiffre_affaires: Number(stats.get(a.code)?.chiffre_affaires ?? 0),
      }))
    },
    async ajouterAmbassadeur(a) {
      check(await db.from("ambassadeurs").insert(a))
    },
    async setAmbassadeurActif(code, actif) {
      check(await db.from("ambassadeurs").update({ actif }).eq("code", code))
    },
    async newsletter() {
      return check(await db.from("newsletter").select("*").order("consentement_at", { ascending: false })) as Abonne[]
    },
    async desinscrire(id) {
      check(await db.from("newsletter").update({ desinscrit_at: new Date().toISOString() }).eq("id", id))
    },
    async donneesPersonne(email) {
      return check(await db.rpc("donnees_personne", { p_email: email }))
    },
    async effacerPersonne(email) {
      return check(await db.rpc("effacer_personne", { p_email: email })) as Effacement
    },
    async purger() {
      check(await db.rpc("lancer_purge"))
    },
  }
}

/* =============================================================================
 * Démo (données fictives, rien n'est enregistré)
 * ========================================================================== */

const PRENOMS = ["Léa", "Hugo", "Inès", "Nathan", "Chloé", "Yanis", "Manon", "Lucas", "Sarah", "Malik", "Jade", "Tom", "Lina", "Enzo", "Zoé", "Rayan", "Camille", "Noah", "Emma", "Adam", "Louise", "Sacha", "Nour", "Théo"]
const NOMS = ["Martin", "Bernard", "Moreau", "Laurent", "Garcia", "Roux", "Fournier", "Girard", "Bonnet", "Dupont", "Lambert", "Fontaine", "Rousseau", "Vincent", "Muller", "Faure", "Blanc", "Guerin", "Boyer", "Chevalier"]
const VILLES = ["Lyon 1er", "Lyon 3e", "Lyon 7e", "Villeurbanne", "Lyon 4e", "Vénissieux", "Lyon 8e", "Caluire"]

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
}
const mail = (p: string, n: string) => `${p}.${n}`.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase() + "@example.com"
const uid = (r: () => number) => "demo-" + Math.floor(r() * 1e12).toString(36)

function genererDemo() {
  const r = rng(2027)
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  const day = (d: number, h = 12) => new Date(Date.UTC(2027, 1, 1 + d, h, Math.floor(r() * 60))).toISOString()

  const ambassadeurs: Omit<Ambassadeur, "places_vendues" | "chiffre_affaires">[] = ["Camille", "Malik", "Jade", "Sacha", "Nour", "Théo", "Louise"].map((p, i) => {
    const n = pick(NOMS)
    return { code: codeDepuisPrenom(p), prenom: p, nom: n, email: mail(p, n), actif: i !== 6, created_at: day(i, 10) }
  })

  const candidatures: Candidature[] = []
  const candPrenoms = ["Camille", "Malik", "Jade", "Sacha", "Nour", "Théo", "Louise", "Inès", "Hugo", "Chloé", "Yanis", "Lina", "Enzo"]
  candPrenoms.forEach((p, i) => {
    const amb = ambassadeurs.find((a) => a.prenom === p)
    const n = amb?.nom ?? pick(NOMS)
    candidatures.push({
      id: uid(r),
      created_at: day(i, 9),
      prenom: p,
      nom: n,
      email: amb?.email ?? mail(p, n),
      tranche_age: pick(["18 – 24 ans", "18 – 24 ans", "25 – 30 ans", "16 – 17 ans", "31 ans et +"]),
      ville: pick(VILLES),
      reseaux: ["Instagram", ...(r() > 0.5 ? ["TikTok"] : []), ...(r() > 0.7 ? ["Facebook"] : [])],
      compte: "@" + p.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") + "_lyon",
      audience: pick(["Moins de 500", "500 – 2 000", "500 – 2 000", "2 000 – 10 000"]),
      motivation: pick([
        "J'adore les festivals en plein air et je veux faire découvrir la scène lyonnaise à mes potes.",
        "Je fais déjà des stories sur les sorties à Lyon, Grand Air colle parfaitement à mon univers.",
        "Je suis bénévole dans une asso de quartier et je connais plein de monde qui adorerait venir.",
      ]),
      plan_action: pick([
        "Un post par semaine, des stories le jour des annonces de groupes et un concours pour gagner 2 places.",
        "Parler du festival dans mon club de sport et à la fac, avec mon code partagé dans notre groupe WhatsApp.",
        "Faire des vidéos TikTok au parc pour montrer le lieu, puis relayer le programme quand il sort.",
      ]),
      engagements: ["Publier au moins 1 post et 3 stories par mois jusqu'au festival", "Vendre des places à 10 € à mon réseau avec mon code perso", "Respecter la charte de com Grand Air (ton, visuels, valeurs)"],
      statut: amb ? "validee" : i === 8 ? "refusee" : "a_etudier",
      code_attribue: amb?.code ?? null,
      decision_at: amb || i === 8 ? day(i + 3, 15) : null,
    })
  })

  const commandes: Commande[] = []
  for (let i = 0; i < 46; i++) {
    const p = pick(PRENOMS), n = pick(NOMS)
    const withCode = r() < 0.45
    const code = withCode ? pick(ambassadeurs.slice(0, 6)).code : null
    const prix = code ? 10 : 12
    const q = 1 + Math.floor(r() * r() * 4)
    const s = r()
    const statut: StatutCommande = i < 3 ? "en_attente" : s < 0.86 ? "payee" : s < 0.95 ? "annulee" : "remboursee"
    const created = day(Math.floor((i / 46) * 100), 8 + Math.floor(r() * 14))
    commandes.push({
      id: uid(r),
      reference: "GA27-" + Math.floor(r() * 1e9).toString(36).toUpperCase().padEnd(6, "X").slice(0, 6),
      created_at: created,
      nom: `${p} ${n}`,
      email: mail(p, n),
      quantite: q,
      prix_unitaire: prix,
      montant_total: q * prix,
      code_ambassadeur: code,
      newsletter: r() < 0.55,
      statut,
      montant_paye: statut === "payee" || statut === "remboursee" ? q * prix : null,
      payee_at: statut === "payee" || statut === "remboursee" ? created : null,
    })
  }
  commandes.sort((a, b) => b.created_at.localeCompare(a.created_at))

  const abonnes: Abonne[] = commandes
    .filter((c) => c.newsletter)
    .map((c) => ({ id: uid(r), email: c.email, source: "billetterie", consentement_at: c.created_at, desinscrit_at: r() < 0.08 ? day(105) : null }))
  for (let i = 0; i < 9; i++) {
    const p = pick(PRENOMS), n = pick(NOMS)
    abonnes.push({ id: uid(r), email: mail(p, n), source: "autre", consentement_at: day(i * 9), desinscrit_at: null })
  }
  const seen = new Set<string>()
  return {
    commandes,
    candidatures,
    ambassadeurs,
    abonnes: abonnes.filter((a) => (seen.has(a.email) ? false : (seen.add(a.email), true))),
  }
}

export function demoSource(): Source {
  const d = genererDemo()
  const wait = <T,>(v: T) => new Promise<T>((res) => setTimeout(() => res(structuredClone(v)), 120))
  const stats = (code: string) => {
    const ok = d.commandes.filter((c) => c.code_ambassadeur === code && c.statut === "payee")
    return { places_vendues: ok.reduce((s, c) => s + c.quantite, 0), chiffre_affaires: ok.reduce((s, c) => s + (c.montant_paye ?? 0), 0) }
  }
  const actifs = () => d.ambassadeurs.filter((a) => a.actif).length
  return {
    mode: "demo",
    commandes: () => wait(d.commandes),
    async setStatutCommande(id, statut) {
      const c = d.commandes.find((x) => x.id === id)
      if (c) c.statut = statut
    },
    candidatures: () => wait(d.candidatures),
    async validerCandidature(id, code) {
      const c = d.candidatures.find((x) => x.id === id)
      if (!c) throw new Error("Candidature introuvable")
      if (!codeValide(code)) throw new Error("Code invalide : format GA-XXXX attendu")
      if (d.ambassadeurs.some((a) => a.code === code)) throw new Error("Ce code est déjà attribué")
      if (actifs() >= MAX_AMBASSADEURS) throw new Error("Limite de 20 ambassadeurs actifs atteinte")
      d.ambassadeurs.push({ code, prenom: c.prenom, nom: c.nom, email: c.email, actif: true, created_at: new Date().toISOString() })
      Object.assign(c, { statut: "validee", code_attribue: code, decision_at: new Date().toISOString() })
    },
    async refuserCandidature(id) {
      const c = d.candidatures.find((x) => x.id === id)
      if (c) Object.assign(c, { statut: "refusee", decision_at: new Date().toISOString() })
    },
    ambassadeurs: () => wait(d.ambassadeurs.map((a) => ({ ...a, ...stats(a.code) }))),
    async ajouterAmbassadeur(a) {
      if (!codeValide(a.code)) throw new Error("Code invalide : format GA-XXXX attendu")
      if (d.ambassadeurs.some((x) => x.code === a.code)) throw new Error("Ce code existe déjà")
      if (actifs() >= MAX_AMBASSADEURS) throw new Error("Limite de 20 ambassadeurs actifs atteinte")
      d.ambassadeurs.push({ ...a, actif: true, created_at: new Date().toISOString() })
    },
    async setAmbassadeurActif(code, actif) {
      const a = d.ambassadeurs.find((x) => x.code === code)
      if (!a) return
      if (actif && !a.actif && actifs() >= MAX_AMBASSADEURS) throw new Error("Limite de 20 ambassadeurs actifs atteinte")
      a.actif = actif
    },
    newsletter: () => wait(d.abonnes),
    async desinscrire(id) {
      const a = d.abonnes.find((x) => x.id === id)
      if (a) a.desinscrit_at = new Date().toISOString()
    },
    async donneesPersonne(email) {
      const e = email.trim().toLowerCase()
      return wait({
        email: e,
        exporte_le: new Date().toISOString(),
        commandes: d.commandes.filter((c) => c.email === e),
        newsletter: d.abonnes.filter((a) => a.email === e),
        candidatures: d.candidatures.filter((c) => c.email === e),
        ambassadeur: d.ambassadeurs.filter((a) => a.email === e),
      })
    },
    async effacerPersonne(email) {
      const e = email.trim().toLowerCase()
      const before = { c: d.commandes.length, n: d.abonnes.length, k: d.candidatures.length, a: d.ambassadeurs.length }
      let anon = 0
      d.commandes = d.commandes.filter((c) => c.email !== e || c.statut === "payee")
      for (const c of d.commandes) if (c.email === e) { c.nom = "anonymisé"; c.email = "anonymise@invalid.local"; anon++ }
      d.abonnes = d.abonnes.filter((a) => a.email !== e)
      d.candidatures = d.candidatures.filter((c) => c.email !== e)
      d.ambassadeurs = d.ambassadeurs.filter((a) => a.email !== e)
      return {
        commandes_supprimees: before.c - d.commandes.length,
        commandes_anonymisees: anon,
        newsletter: before.n - d.abonnes.length,
        candidatures: before.k - d.candidatures.length,
        ambassadeurs: before.a - d.ambassadeurs.length,
      }
    },
    async purger() {
      d.commandes = d.commandes.filter((c) => !(c.statut === "annulee" && Date.now() - +new Date(c.created_at) > 30 * 864e5))
    },
  }
}

/* =============================================================================
 * Utilitaires
 * ========================================================================== */

export const euro = (n: number) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: n % 1 ? 2 : 0 }).format(n)
export const dateCourte = (iso: string) => new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso))

export function telechargerCSV(nom: string, lignes: Record<string, unknown>[]) {
  if (!lignes.length) return
  const cols = Object.keys(lignes[0])
  const cell = (v: unknown) => {
    const s = v == null ? "" : Array.isArray(v) ? v.join(" | ") : String(v)
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = "﻿" + [cols.join(";"), ...lignes.map((l) => cols.map((c) => cell(l[c])).join(";"))].join("\n")
  telechargerFichier(nom, csv, "text/csv;charset=utf-8")
}

export function telechargerFichier(nom: string, contenu: string, type: string) {
  const url = URL.createObjectURL(new Blob([contenu], { type }))
  const a = document.createElement("a")
  a.href = url
  a.download = nom
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
