import { useMemo, useState, type FormEvent } from "react"

import { cn } from "@/lib/utils"
import {
  MAX_AMBASSADEURS,
  codeDepuisPrenom,
  codeValide,
  dateCourte,
  euro,
  telechargerCSV,
  telechargerFichier,
  type Candidature,
  type Commande,
  type StatutCandidature,
  type StatutCommande,
} from "./data"
import {
  Btn,
  Card,
  Chips,
  Drawer,
  Field,
  Loading,
  Meter,
  PageTitle,
  STATUTS_COMMANDE,
  SearchInput,
  Stat,
  StatutBadge,
  Table,
  useAction,
  useAdmin,
  useLoad,
} from "./ui"

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
const matches = (q: string, ...fields: (string | null | undefined)[]) => !q || fields.some((f) => f && norm(f).includes(norm(q)))

/* =============================================================================
 * Tableau de bord
 * ========================================================================== */

export function Dashboard({ go }: { go: (r: string) => void }) {
  const { data } = useLoad(async (s) => {
    const [c, k, a, n] = await Promise.all([s.commandes(), s.candidatures(), s.ambassadeurs(), s.newsletter()])
    return { c, k, a, n }
  })
  if (!data) return <Loading />
  const payees = data.c.filter((c) => c.statut === "payee")
  const places = payees.reduce((s, c) => s + c.quantite, 0)
  const recettes = payees.reduce((s, c) => s + (c.montant_paye ?? c.montant_total), 0)
  const viaAmb = payees.filter((c) => c.code_ambassadeur).reduce((s, c) => s + c.quantite, 0)
  const attente = data.c.filter((c) => c.statut === "en_attente").length
  const aEtudier = data.k.filter((k) => k.statut === "a_etudier").length
  const actifs = data.a.filter((a) => a.actif).length
  const abonnes = data.n.filter((n) => !n.desinscrit_at).length
  const top = [...data.a].sort((x, y) => y.places_vendues - x.places_vendues).slice(0, 5)
  const maxTop = Math.max(1, ...top.map((t) => t.places_vendues))

  return (
    <>
      <PageTitle title="Tableau de bord" sub="Billetterie de la soirée concerts du samedi 29 mai, ambassadeurs et newsletter." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat accent label="Places vendues" value={places} note={`${viaAmb} via un ambassadeur`} />
        <Stat label="Recettes encaissées" value={euro(recettes)} note={`${payees.length} commandes payées`} />
        <Stat label="Paiements en attente" value={attente} note="Commandes créées, paiement non reçu" />
        <Stat label="Abonnés newsletter" value={abonnes} note="Consentement donné, non désinscrits" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl">Top ambassadeurs</h2>
            <Btn tone="ghost" onClick={() => go("ambassadeurs")}>Tout voir →</Btn>
          </div>
          {top.length === 0 ? (
            <p className="mt-4 text-nuit/60">Aucun ambassadeur pour l'instant.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {top.map((a, i) => (
                <li key={a.code} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-3">
                  <span className="font-display text-lg text-nuit/40">{i + 1}</span>
                  <div>
                    <p className="text-sm font-bold">
                      {a.prenom} {a.nom} <span className="font-normal text-nuit/50">· {a.code}</span>
                    </p>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-ciel-pale">
                      <div className="h-full rounded-full bg-nuit" style={{ width: `${(a.places_vendues / maxTop) * 100}%` }} />
                    </div>
                  </div>
                  <span className="text-sm font-bold tabular-nums">{a.places_vendues} pl.</span>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="font-display text-2xl">Programme ambassadeurs</h2>
            <div className="mt-4">
              <Meter label="Ambassadeurs actifs" value={actifs} max={MAX_AMBASSADEURS} />
            </div>
            <p className="mt-4 text-sm text-nuit/70">
              {aEtudier > 0 ? (
                <>
                  <strong className="text-nuit">{aEtudier} candidature{aEtudier > 1 ? "s" : ""} à étudier.</strong> Réponse promise sous 7 jours.
                </>
              ) : (
                "Aucune candidature en attente."
              )}
            </p>
            {aEtudier > 0 && (
              <Btn className="mt-4" onClick={() => go("candidatures")}>
                Étudier les candidatures
              </Btn>
            )}
          </Card>
          <Card>
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl">Dernières commandes</h2>
              <Btn tone="ghost" onClick={() => go("commandes")}>Tout voir →</Btn>
            </div>
            <ul className="mt-3 divide-y divide-nuit/5">
              {data.c.slice(0, 5).map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{c.nom}</span>
                    <span className="text-nuit/55">
                      {c.quantite} place{c.quantite > 1 ? "s" : ""} · {dateCourte(c.created_at)}
                    </span>
                  </span>
                  <StatutBadge statut={c.statut} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  )
}

/* =============================================================================
 * Commandes
 * ========================================================================== */

export function Commandes() {
  const { src } = useAdmin()
  const { data } = useLoad((s) => s.commandes())
  const { run, busy } = useAction()
  const [q, setQ] = useState("")
  const [f, setF] = useState<"tous" | StatutCommande>("tous")
  const [sel, setSel] = useState<Commande | null>(null)

  const list = useMemo(() => (data ?? []).filter((c) => (f === "tous" || c.statut === f) && matches(q, c.reference, c.nom, c.email, c.code_ambassadeur)), [data, q, f])
  if (!data) return <Loading />
  const count = (s: StatutCommande) => data.filter((c) => c.statut === s).length
  const current = sel && data.find((c) => c.id === sel.id)

  const changer = (c: Commande, statut: StatutCommande, msg: string) => {
    if (!window.confirm(`${msg}\n\nCommande ${c.reference} · ${c.nom}`)) return
    run(() => src.setStatutCommande(c.id, statut), "Statut mis à jour")
  }

  return (
    <>
      <PageTitle
        title="Commandes"
        sub="Le statut « Payée » est posé automatiquement par Stripe après le paiement."
        actions={
          <Btn tone="ghost" onClick={() => telechargerCSV("commandes-grand-air.csv", list.map(({ id: _id, ...c }) => c))}>
            ⬇ Exporter (CSV)
          </Btn>
        }
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Chips value={f} onChange={setF} options={[{ id: "tous", label: "Toutes", n: data.length }, ...STATUTS_COMMANDE.map((s) => ({ ...s, n: count(s.id) }))]} />
        <SearchInput value={q} onChange={setQ} placeholder="Référence, nom, e-mail, code…" />
      </div>
      <Table head={["Référence", "Date", "Client", "Places", "Code", "Montant", "Statut"]} empty={list.length === 0}>
        {list.map((c) => (
          <tr key={c.id} className="cursor-pointer hover:bg-ciel-pale/50" onClick={() => setSel(c)}>
            <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-bold">{c.reference}</td>
            <td className="whitespace-nowrap px-4 py-3 text-nuit/70">{dateCourte(c.created_at)}</td>
            <td className="px-4 py-3">
              <span className="block font-bold">{c.nom}</span>
              <span className="text-xs text-nuit/55">{c.email}</span>
            </td>
            <td className="px-4 py-3 tabular-nums">{c.quantite}</td>
            <td className="whitespace-nowrap px-4 py-3 text-xs">{c.code_ambassadeur ?? <span className="text-nuit/35">—</span>}</td>
            <td className="whitespace-nowrap px-4 py-3 font-bold tabular-nums">{euro(c.montant_paye ?? c.montant_total)}</td>
            <td className="px-4 py-3">
              <StatutBadge statut={c.statut} />
            </td>
          </tr>
        ))}
      </Table>

      <Drawer open={!!current} onClose={() => setSel(null)} title={current?.reference}>
        {current && (
          <>
            <StatutBadge statut={current.statut} />
            <div className="grid grid-cols-2 gap-4">
              <Field label="Client">{current.nom}</Field>
              <Field label="E-mail">
                <a className="underline decoration-manche underline-offset-2" href={`mailto:${current.email}`}>
                  {current.email}
                </a>
              </Field>
              <Field label="Créée le">{dateCourte(current.created_at)}</Field>
              <Field label="Payée le">{current.payee_at ? dateCourte(current.payee_at) : "—"}</Field>
              <Field label="Places">
                {current.quantite} × {euro(current.prix_unitaire)}
              </Field>
              <Field label="Montant">{euro(current.montant_paye ?? current.montant_total)}</Field>
              <Field label="Code ambassadeur">{current.code_ambassadeur ?? "Aucun"}</Field>
              <Field label="Newsletter">{current.newsletter ? "Oui (consentement donné)" : "Non"}</Field>
            </div>
            <Card className="bg-ciel-pale/60 text-sm ring-0">
              Les remboursements se font dans le tableau de bord Stripe : le statut passe alors automatiquement à « Remboursée ». Les boutons
              ci-dessous servent aux corrections manuelles.
            </Card>
            <div className="flex flex-wrap gap-2">
              {current.statut === "en_attente" && (
                <Btn tone="danger" disabled={busy} onClick={() => changer(current, "annulee", "Annuler cette commande non payée ?")}>
                  Annuler la commande
                </Btn>
              )}
              {current.statut === "payee" && (
                <Btn tone="danger" disabled={busy} onClick={() => changer(current, "remboursee", "Marquer cette commande comme remboursée ?")}>
                  Marquer remboursée
                </Btn>
              )}
            </div>
          </>
        )}
      </Drawer>
    </>
  )
}

/* =============================================================================
 * Candidatures
 * ========================================================================== */

export function Candidatures() {
  const { src } = useAdmin()
  const { data } = useLoad(async (s) => ({ k: await s.candidatures(), a: await s.ambassadeurs() }))
  const { run, busy } = useAction()
  const [f, setF] = useState<StatutCandidature>("a_etudier")
  const [sel, setSel] = useState<string | null>(null)
  const [code, setCode] = useState("")

  if (!data) return <Loading />
  const actifs = data.a.filter((a) => a.actif).length
  const list = data.k.filter((k) => k.statut === f)
  const current = data.k.find((k) => k.id === sel) ?? null
  const ouvrir = (k: Candidature) => {
    setSel(k.id)
    setCode(codeDepuisPrenom(k.prenom))
  }
  const plein = actifs >= MAX_AMBASSADEURS

  return (
    <>
      <PageTitle title="Candidatures ambassadeurs" sub="Questionnaires reçus depuis le site. Valider une candidature crée l'ambassadeur et son code de vente." />
      <Card className="mb-6">
        <Meter label="Places d'ambassadeurs occupées" value={actifs} max={MAX_AMBASSADEURS} />
      </Card>
      <div className="mb-4">
        <Chips
          value={f}
          onChange={setF}
          options={(["a_etudier", "validee", "refusee"] as const).map((id) => ({
            id,
            label: { a_etudier: "À étudier", validee: "Validées", refusee: "Refusées" }[id],
            n: data.k.filter((k) => k.statut === id).length,
          }))}
        />
      </div>
      {list.length === 0 ? (
        <Card>
          <p className="text-center text-nuit/60">Aucune candidature ici.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((k) => (
            <button key={k.id} type="button" onClick={() => ouvrir(k)} className="rounded-3xl bg-white p-5 text-left ring-1 ring-nuit/10 transition hover:-translate-y-0.5 hover:ring-nuit/30">
              <div className="flex items-start justify-between gap-3">
                <p className="font-display text-xl">
                  {k.prenom} {k.nom}
                </p>
                <StatutBadge statut={k.statut} />
              </div>
              <p className="mt-1 text-sm text-nuit/60">
                {k.tranche_age} · {k.ville} · reçue le {dateCourte(k.created_at)}
              </p>
              <p className="mt-3 flex flex-wrap gap-1.5">
                {k.reseaux.map((r) => (
                  <span key={r} className="rounded-full bg-ciel-pale px-2.5 py-0.5 text-xs font-bold">
                    {r}
                  </span>
                ))}
                <span className="rounded-full bg-[#fde7f0] px-2.5 py-0.5 text-xs font-bold">{k.audience} abonnés</span>
              </p>
              <p className="mt-3 line-clamp-2 text-sm text-nuit/75">{k.motivation}</p>
            </button>
          ))}
        </div>
      )}

      <Drawer open={!!current} onClose={() => setSel(null)} title={current && `${current.prenom} ${current.nom}`}>
        {current && (
          <>
            <StatutBadge statut={current.statut} />
            <div className="grid grid-cols-2 gap-4">
              <Field label="E-mail">
                <a className="underline decoration-manche underline-offset-2" href={`mailto:${current.email}`}>
                  {current.email}
                </a>
              </Field>
              <Field label="Âge · ville">
                {current.tranche_age} · {current.ville}
              </Field>
              <Field label="Réseaux">{current.reseaux.join(", ")}</Field>
              <Field label="Compte · audience">
                {current.compte} · {current.audience}
              </Field>
            </div>
            <Field label="Pourquoi Grand Air ?">
              <p className="whitespace-pre-line rounded-2xl bg-white p-4 ring-1 ring-nuit/10">{current.motivation}</p>
            </Field>
            <Field label="Comment il/elle en parlerait">
              <p className="whitespace-pre-line rounded-2xl bg-white p-4 ring-1 ring-nuit/10">{current.plan_action}</p>
            </Field>
            <Field label="Engagements acceptés">
              <ul className="list-inside list-disc text-sm">
                {current.engagements.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </Field>

            {current.statut === "a_etudier" ? (
              <Card className="space-y-3">
                <label className="block">
                  <span className="text-sm font-bold">Code de vente attribué</span>
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className={cn("mt-1 w-full rounded-xl border-2 px-3 py-2 font-bold tracking-wider outline-none", codeValide(code) ? "border-nuit/20 focus:border-manche" : "border-manche")}
                  />
                  <span className="mt-1 block text-xs text-nuit/60">Format GA-XXXX. Crée aussi ce code promo dans Stripe (coupon 2 €).</span>
                </label>
                {plein && <p className="text-sm font-bold text-[#b42318]">Les 20 places d'ambassadeurs sont occupées.</p>}
                <div className="flex flex-wrap gap-2">
                  <Btn tone="ok" disabled={busy || plein || !codeValide(code)} onClick={() => run(() => src.validerCandidature(current.id, code), `${current.prenom} est ambassadeur·rice (${code})`)}>
                    ✓ Valider avec ce code
                  </Btn>
                  <Btn tone="danger" disabled={busy} onClick={() => window.confirm(`Refuser la candidature de ${current.prenom} ?`) && run(() => src.refuserCandidature(current.id), "Candidature refusée")}>
                    Refuser
                  </Btn>
                </div>
                <p className="text-xs text-nuit/55">Pense à répondre par e-mail : la décision n'est pas envoyée automatiquement.</p>
              </Card>
            ) : (
              <Field label="Décision">
                {current.statut === "validee" ? `Validée · code ${current.code_attribue}` : "Refusée"}
                {current.decision_at && ` · ${dateCourte(current.decision_at)}`}
              </Field>
            )}
          </>
        )}
      </Drawer>
    </>
  )
}

/* =============================================================================
 * Ambassadeurs
 * ========================================================================== */

export function Ambassadeurs() {
  const { src } = useAdmin()
  const { data } = useLoad((s) => s.ambassadeurs())
  const { run, busy } = useAction()
  const [form, setForm] = useState({ prenom: "", nom: "", email: "", code: "" })
  const [open, setOpen] = useState(false)

  if (!data) return <Loading />
  const list = [...data].sort((a, b) => Number(b.actif) - Number(a.actif) || b.places_vendues - a.places_vendues)
  const actifs = data.filter((a) => a.actif).length
  const totalPlaces = data.reduce((s, a) => s + a.places_vendues, 0)

  const ajouter = async (e: FormEvent) => {
    e.preventDefault()
    const ok = await run(() => src.ajouterAmbassadeur({ ...form, code: form.code || codeDepuisPrenom(form.prenom), email: form.email.trim().toLowerCase() }), "Ambassadeur ajouté")
    if (ok) {
      setForm({ prenom: "", nom: "", email: "", code: "" })
      setOpen(false)
    }
  }

  return (
    <>
      <PageTitle
        title="Ambassadeurs"
        sub={`${actifs} actifs sur ${MAX_AMBASSADEURS} · ${totalPlaces} places vendues avec un code`}
        actions={
          <>
            <Btn tone="ghost" onClick={() => telechargerCSV("ambassadeurs-grand-air.csv", list)}>
              ⬇ Exporter (CSV)
            </Btn>
            <Btn onClick={() => setOpen((o) => !o)} disabled={actifs >= MAX_AMBASSADEURS}>
              + Ajouter
            </Btn>
          </>
        }
      />
      {open && (
        <Card className="mb-6">
          <form onSubmit={ajouter} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
            {(["prenom", "nom", "email"] as const).map((k) => (
              <label key={k} className="block text-sm font-bold">
                {{ prenom: "Prénom", nom: "Nom", email: "E-mail" }[k]}
                <input
                  required
                  type={k === "email" ? "email" : "text"}
                  value={form[k]}
                  onChange={(e) => setForm((s) => ({ ...s, [k]: e.target.value }))}
                  className="mt-1 w-full rounded-xl border-2 border-nuit/15 px-3 py-2 font-normal outline-none focus:border-manche"
                />
              </label>
            ))}
            <label className="block text-sm font-bold">
              Code
              <input
                value={form.code}
                placeholder={form.prenom ? codeDepuisPrenom(form.prenom) : "GA-PRENOM"}
                onChange={(e) => setForm((s) => ({ ...s, code: e.target.value.toUpperCase() }))}
                className="mt-1 w-full rounded-xl border-2 border-nuit/15 px-3 py-2 font-bold tracking-wider outline-none focus:border-manche"
              />
            </label>
            <Btn type="submit" disabled={busy}>
              Enregistrer
            </Btn>
          </form>
          <p className="mt-3 text-xs text-nuit/55">En général, on passe plutôt par « Candidatures » → Valider. Crée aussi le code promo dans Stripe.</p>
        </Card>
      )}
      <Table head={["Ambassadeur", "Code", "Places vendues", "Recettes", "Depuis", "Statut", ""]} empty={list.length === 0}>
        {list.map((a) => (
          <tr key={a.code} className={cn(!a.actif && "opacity-55")}>
            <td className="px-4 py-3">
              <span className="block font-bold">
                {a.prenom} {a.nom}
              </span>
              <span className="text-xs text-nuit/55">{a.email}</span>
            </td>
            <td className="px-4 py-3 font-mono text-xs font-bold">{a.code}</td>
            <td className="px-4 py-3 font-bold tabular-nums">{a.places_vendues}</td>
            <td className="px-4 py-3 tabular-nums">{euro(a.chiffre_affaires)}</td>
            <td className="whitespace-nowrap px-4 py-3 text-nuit/60">{dateCourte(a.created_at)}</td>
            <td className="px-4 py-3">
              <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", a.actif ? "bg-[#e7f5ee] text-[#0e5c39]" : "bg-[#eef0f4] text-[#4b5165]")}>
                {a.actif ? "✓ Actif" : "⏸ Inactif"}
              </span>
            </td>
            <td className="px-4 py-3 text-right">
              <Btn tone="ghost" disabled={busy} onClick={() => run(() => src.setAmbassadeurActif(a.code, !a.actif), a.actif ? "Code désactivé" : "Code réactivé")}>
                {a.actif ? "Désactiver" : "Réactiver"}
              </Btn>
            </td>
          </tr>
        ))}
      </Table>
      <p className="mt-3 text-xs text-nuit/55">Désactiver un code empêche la base de l'accepter. Désactive-le aussi dans Stripe (Coupons → Codes promo).</p>
    </>
  )
}

/* =============================================================================
 * Newsletter
 * ========================================================================== */

export function Newsletter() {
  const { src } = useAdmin()
  const { data } = useLoad((s) => s.newsletter())
  const { run, busy } = useAction()
  const [q, setQ] = useState("")
  const [f, setF] = useState<"actifs" | "desinscrits">("actifs")
  if (!data) return <Loading />
  const actifs = data.filter((a) => !a.desinscrit_at)
  const list = data.filter((a) => (f === "actifs" ? !a.desinscrit_at : a.desinscrit_at) && matches(q, a.email))
  return (
    <>
      <PageTitle
        title="Newsletter"
        sub="Uniquement les personnes qui ont coché la case. Exporte la liste vers ton outil d'envoi (Brevo, Mailchimp…)."
        actions={
          <Btn tone="ghost" disabled={!actifs.length} onClick={() => telechargerCSV("newsletter-grand-air.csv", actifs.map(({ email, source, consentement_at }) => ({ email, source, consentement_at })))}>
            ⬇ Exporter les abonnés (CSV)
          </Btn>
        }
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Chips
          value={f}
          onChange={setF}
          options={[
            { id: "actifs", label: "Abonnés", n: actifs.length },
            { id: "desinscrits", label: "Désinscrits", n: data.length - actifs.length },
          ]}
        />
        <SearchInput value={q} onChange={setQ} placeholder="Rechercher un e-mail…" />
      </div>
      <Table head={["E-mail", "Source", "Consentement", f === "actifs" ? "" : "Désinscrit le"]} empty={list.length === 0}>
        {list.map((a) => (
          <tr key={a.id}>
            <td className="px-4 py-3 font-bold">{a.email}</td>
            <td className="px-4 py-3 capitalize text-nuit/70">{a.source}</td>
            <td className="whitespace-nowrap px-4 py-3 text-nuit/70">{dateCourte(a.consentement_at)}</td>
            <td className="px-4 py-3 text-right">
              {a.desinscrit_at ? (
                <span className="text-nuit/60">{dateCourte(a.desinscrit_at)}</span>
              ) : (
                <Btn tone="ghost" disabled={busy} onClick={() => window.confirm(`Désinscrire ${a.email} ?`) && run(() => src.desinscrire(a.id), "Désinscription enregistrée")}>
                  Désinscrire
                </Btn>
              )}
            </td>
          </tr>
        ))}
      </Table>
    </>
  )
}

/* =============================================================================
 * RGPD
 * ========================================================================== */

export function Rgpd() {
  const { src, notify, bump } = useAdmin()
  const [email, setEmail] = useState("")
  const [result, setResult] = useState<Record<string, unknown> | null>(null)
  const [busy, setBusy] = useState(false)

  const chercher = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      setResult((await src.donneesPersonne(email)) as Record<string, unknown>)
    } catch (err) {
      notify((err as Error).message, "err")
    } finally {
      setBusy(false)
    }
  }
  const nb = (k: string) => ((result?.[k] as unknown[]) ?? []).length
  const total = result ? nb("commandes") + nb("newsletter") + nb("candidatures") + nb("ambassadeur") : 0

  const effacer = async () => {
    if (!result) return
    if (!window.confirm(`Effacer toutes les données de ${result.email} ?\n\nLes commandes payées seront anonymisées (pièces comptables), tout le reste sera supprimé définitivement.`)) return
    setBusy(true)
    try {
      const r = await src.effacerPersonne(String(result.email))
      notify(`Effacement fait : ${Object.entries(r).map(([k, v]) => `${v} ${k.replace(/_/g, " ")}`).join(", ")}`, "ok")
      setResult(null)
      setEmail("")
      bump()
    } catch (err) {
      notify((err as Error).message, "err")
    } finally {
      setBusy(false)
    }
  }

  const purger = async () => {
    if (!window.confirm("Lancer la purge des données arrivées en fin de conservation ?")) return
    setBusy(true)
    try {
      await src.purger()
      notify("Purge effectuée", "ok")
      bump()
    } catch (err) {
      notify((err as Error).message, "err")
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageTitle title="RGPD" sub="Répondre aux demandes d'accès et d'effacement (délai légal : un mois), et appliquer les durées de conservation." />
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <h2 className="font-display text-2xl">Demande d'une personne</h2>
          <form onSubmit={chercher} className="mt-4 flex flex-wrap gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="adresse@e-mail.fr"
              className="min-w-0 flex-1 rounded-full border-2 border-nuit/15 px-4 py-2 outline-none focus:border-manche"
            />
            <Btn type="submit" disabled={busy}>
              Rechercher
            </Btn>
          </form>
          {result && (
            <div className="mt-5 space-y-4">
              {total === 0 ? (
                <p className="rounded-2xl bg-ciel-pale p-4 text-sm">Aucune donnée pour {String(result.email)}.</p>
              ) : (
                <>
                  <ul className="grid grid-cols-2 gap-3 text-sm xl:grid-cols-4">
                    {[
                      ["commandes", "Commandes"],
                      ["newsletter", "Newsletter"],
                      ["candidatures", "Candidatures"],
                      ["ambassadeur", "Ambassadeur"],
                    ].map(([k, l]) => (
                      <li key={k} className="rounded-2xl bg-ciel-pale p-3">
                        <span className="block font-display text-2xl">{nb(k)}</span>
                        {l}
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-2">
                    <Btn tone="ghost" onClick={() => telechargerFichier(`donnees-${String(result.email)}.json`, JSON.stringify(result, null, 2), "application/json")}>
                      ⬇ Exporter (droit d'accès)
                    </Btn>
                    <Btn tone="danger" disabled={busy} onClick={effacer}>
                      Effacer ses données
                    </Btn>
                  </div>
                  <p className="text-xs text-nuit/55">L'export JSON est à envoyer à la personne. L'effacement est définitif ; les commandes payées sont seulement anonymisées.</p>
                </>
              )}
            </div>
          )}
        </Card>
        <Card>
          <h2 className="font-display text-2xl">Durées de conservation</h2>
          <ul className="mt-3 space-y-2 text-sm text-nuit/80">
            <li>• Commandes non payées : supprimées après 30 jours</li>
            <li>• Commandes payées : anonymisées 1 an après le festival</li>
            <li>• Candidatures refusées : supprimées 6 mois après la réponse</li>
            <li>• Candidatures et ambassadeurs : supprimés 1 an après le festival</li>
            <li>• Désinscrits newsletter : supprimés après 30 jours</li>
          </ul>
          <Btn className="mt-5" tone="ghost" disabled={busy} onClick={purger}>
            Lancer la purge maintenant
          </Btn>
          <p className="mt-2 text-xs text-nuit/55">Peut aussi tourner chaque nuit automatiquement (voir BASE-DE-DONNEES.md).</p>
        </Card>
      </div>
    </>
  )
}
