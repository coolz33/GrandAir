import { SUPABASE_KEY, SUPABASE_URL } from "@/config"

/**
 * Accès à la base Supabase.
 * Le site n'appelle que des fonctions SQL sécurisées (voir supabase/schema.sql) :
 * il ne peut ni lire ni modifier les tables directement.
 */
export const dbOn = SUPABASE_URL.length > 0 && SUPABASE_KEY.length > 0

async function rpc<T = void>(fn: string, args: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => "")
    throw new Error(`Base de données (${res.status}) ${detail}`)
  }
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

/** Enregistre la commande « en attente » ; renvoie le montant calculé par la base. */
export function creerCommande(c: { reference: string; nom: string; email: string; quantite: number; code: string | null; newsletter: boolean }) {
  return rpc<number>("creer_commande", {
    p_reference: c.reference,
    p_nom: c.nom,
    p_email: c.email,
    p_quantite: c.quantite,
    p_code: c.code,
    p_newsletter: c.newsletter,
  })
}

export function inscrireNewsletter(email: string, source: "billetterie" | "ambassadeurs" | "autre") {
  return rpc("inscrire_newsletter", { p_email: email, p_source: source })
}

export function deposerCandidature(c: {
  prenom: string
  nom: string
  email: string
  trancheAge: string
  ville: string
  reseaux: string[]
  compte: string
  audience: string
  motivation: string
  plan: string
  engagements: string[]
  consentement: boolean
}) {
  return rpc("deposer_candidature", {
    p_prenom: c.prenom,
    p_nom: c.nom,
    p_email: c.email,
    p_tranche_age: c.trancheAge,
    p_ville: c.ville,
    p_reseaux: c.reseaux,
    p_compte: c.compte,
    p_audience: c.audience,
    p_motivation: c.motivation,
    p_plan: c.plan,
    p_engagements: c.engagements,
    p_consentement: c.consentement,
  })
}
