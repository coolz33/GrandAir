-- =============================================================================
-- Grand Air 2027 · Base de données (Supabase / PostgreSQL)
--
-- À coller une seule fois dans Supabase → SQL Editor → « Run ».
-- Voir BASE-DE-DONNEES.md pour la mise en place complète.
--
-- Principe de sécurité :
--   · Le site public n'a AUCUN accès direct aux tables (RLS activé, aucune
--     politique) : il ne peut ni lire ni modifier les données.
--   · Il ne peut qu'appeler 3 fonctions qui vérifient tout côté serveur :
--       creer_commande(), inscrire_newsletter(), deposer_candidature().
--   · Le prix est recalculé par la base (12 € ou 10 € avec un code
--     ambassadeur actif) : impossible de le truquer depuis le navigateur.
--   · Le statut « payée » n'est posé que par le webhook Stripe (clé secrète
--     serveur), jamais par le site.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.statut_commande as enum ('en_attente', 'payee', 'annulee', 'remboursee');
create type public.statut_candidature as enum ('a_etudier', 'validee', 'refusee');

-- ---------------------------------------------------------------------------
-- Ambassadeurs (20 maximum) et leurs codes de vente
-- ---------------------------------------------------------------------------
create table public.ambassadeurs (
  code        text primary key check (code ~ '^GA-[A-Z0-9]{3,12}$'),
  prenom      text not null,
  nom         text not null,
  email       text not null,
  actif       boolean not null default true,
  created_at  timestamptz not null default now()
);

-- 20 ambassadeurs actifs au maximum
create function public.limiter_ambassadeurs() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.actif and (select count(*) from public.ambassadeurs where actif and code <> new.code) >= 20 then
    raise exception 'Limite de 20 ambassadeurs actifs atteinte';
  end if;
  return new;
end $$;

create trigger ambassadeurs_max_20
  before insert or update on public.ambassadeurs
  for each row execute function public.limiter_ambassadeurs();

-- ---------------------------------------------------------------------------
-- Commandes (billets soirée concerts)
-- ---------------------------------------------------------------------------
create table public.commandes (
  id                    uuid primary key default gen_random_uuid(),
  reference             text not null unique check (reference ~ '^GA27-[A-Z0-9]{6}$'),
  created_at            timestamptz not null default now(),
  nom                   text not null check (char_length(nom) between 2 and 120),
  email                 text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  quantite              int  not null check (quantite between 1 and 8),
  prix_unitaire         numeric(6,2) not null check (prix_unitaire in (10, 12)),
  montant_total         numeric(8,2) not null,
  code_ambassadeur      text references public.ambassadeurs (code) on update cascade on delete set null,
  newsletter            boolean not null default false,
  conditions_acceptees  timestamptz not null default now(),
  statut                public.statut_commande not null default 'en_attente',
  stripe_session_id     text unique,
  stripe_payment_intent text unique,
  montant_paye          numeric(8,2),
  payee_at              timestamptz,
  anonymisee_at         timestamptz,
  constraint montant_coherent check (montant_total = quantite * prix_unitaire)
);

create index commandes_statut_idx on public.commandes (statut);
create index commandes_code_idx   on public.commandes (code_ambassadeur);
create index commandes_email_idx  on public.commandes (lower(email));

-- ---------------------------------------------------------------------------
-- Newsletter (consentement explicite, jamais coché par défaut)
-- ---------------------------------------------------------------------------
create table public.newsletter (
  id              uuid primary key default gen_random_uuid(),
  email           text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  source          text not null check (source in ('billetterie', 'ambassadeurs', 'autre')),
  consentement_at timestamptz not null default now(),
  desinscrit_at   timestamptz
);
create unique index newsletter_email_unique on public.newsletter (lower(email));

-- ---------------------------------------------------------------------------
-- Candidatures ambassadeurs (questionnaire)
-- ---------------------------------------------------------------------------
create table public.candidatures (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  prenom          text not null check (char_length(prenom) between 1 and 80),
  nom             text not null check (char_length(nom) between 1 and 80),
  email           text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  tranche_age     text not null check (tranche_age in ('16 – 17 ans', '18 – 24 ans', '25 – 30 ans', '31 ans et +')),
  ville           text not null check (char_length(ville) <= 120),
  reseaux         text[] not null check (cardinality(reseaux) between 1 and 6),
  compte          text not null check (char_length(compte) <= 200),
  audience        text not null check (char_length(audience) <= 40),
  motivation      text not null check (char_length(motivation) between 30 and 2000),
  plan_action     text not null check (char_length(plan_action) between 30 and 2000),
  engagements     text[] not null,
  consentement_at timestamptz not null default now(),
  statut          public.statut_candidature not null default 'a_etudier',
  code_attribue   text references public.ambassadeurs (code) on update cascade on delete set null,
  decision_at     timestamptz
);

-- ---------------------------------------------------------------------------
-- Sécurité : RLS activé partout, AUCUNE politique pour le public.
-- Seule l'équipe (tableau de bord Supabase / clé service) voit les données.
-- ---------------------------------------------------------------------------
alter table public.ambassadeurs enable row level security;
alter table public.commandes    enable row level security;
alter table public.newsletter   enable row level security;
alter table public.candidatures enable row level security;

revoke all on public.ambassadeurs, public.commandes, public.newsletter, public.candidatures from anon, authenticated;

-- =============================================================================
-- Fonctions appelées par le site (seul point d'entrée public)
-- =============================================================================

-- Crée une commande « en attente » avant la redirection vers Stripe.
-- Retourne le montant calculé par la base.
create function public.creer_commande(
  p_reference  text,
  p_nom        text,
  p_email      text,
  p_quantite   int,
  p_code       text,
  p_newsletter boolean
) returns numeric
language plpgsql security definer set search_path = '' as $$
declare
  v_code text := nullif(upper(trim(p_code)), '');
  v_prix numeric(6,2) := 12;
begin
  if v_code is not null and exists (select 1 from public.ambassadeurs a where a.code = v_code and a.actif) then
    v_prix := 10;
  else
    v_code := null;  -- code inconnu ou inactif : prix normal, code ignoré
  end if;

  insert into public.commandes (reference, nom, email, quantite, prix_unitaire, montant_total, code_ambassadeur, newsletter)
  values (upper(trim(p_reference)), trim(p_nom), lower(trim(p_email)), p_quantite, v_prix, v_prix * p_quantite, v_code, coalesce(p_newsletter, false));

  if p_newsletter then
    perform public.inscrire_newsletter(p_email, 'billetterie');
  end if;

  return v_prix * p_quantite;
end $$;

-- Inscription newsletter (idempotente ; réinscrit si la personne s'était désinscrite).
create function public.inscrire_newsletter(p_email text, p_source text default 'autre')
returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.newsletter (email, source)
  values (lower(trim(p_email)), coalesce(p_source, 'autre'))
  on conflict ((lower(email))) do update
    set desinscrit_at = null, consentement_at = now()
    where public.newsletter.desinscrit_at is not null;
end $$;

-- Dépôt d'une candidature ambassadeur.
create function public.deposer_candidature(
  p_prenom      text,
  p_nom         text,
  p_email       text,
  p_tranche_age text,
  p_ville       text,
  p_reseaux     text[],
  p_compte      text,
  p_audience    text,
  p_motivation  text,
  p_plan        text,
  p_engagements text[],
  p_consentement boolean
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(p_consentement, false) then
    raise exception 'Consentement requis';
  end if;
  insert into public.candidatures (prenom, nom, email, tranche_age, ville, reseaux, compte, audience, motivation, plan_action, engagements)
  values (trim(p_prenom), trim(p_nom), lower(trim(p_email)), p_tranche_age, trim(p_ville), p_reseaux, trim(p_compte), p_audience, trim(p_motivation), trim(p_plan), p_engagements);
end $$;

revoke all on function public.creer_commande(text, text, text, int, text, boolean) from public, anon, authenticated;
revoke all on function public.inscrire_newsletter(text, text) from public, anon, authenticated;
revoke all on function public.deposer_candidature(text, text, text, text, text, text[], text, text, text, text, text[], boolean) from public, anon, authenticated;
revoke all on function public.limiter_ambassadeurs() from public, anon, authenticated;

grant execute on function public.creer_commande(text, text, text, int, text, boolean) to anon;
grant execute on function public.inscrire_newsletter(text, text) to anon;
grant execute on function public.deposer_candidature(text, text, text, text, text, text[], text, text, text, text, text[], boolean) to anon;

-- =============================================================================
-- Vues de suivi pour l'équipe (tableau de bord Supabase uniquement)
-- =============================================================================

-- Classement des ambassadeurs (places payées vendues avec leur code)
create view public.classement_ambassadeurs with (security_invoker = on) as
select a.code, a.prenom, a.nom,
       coalesce(sum(c.quantite) filter (where c.statut = 'payee'), 0) as places_vendues,
       coalesce(sum(c.montant_paye) filter (where c.statut = 'payee'), 0) as chiffre_affaires
from public.ambassadeurs a
left join public.commandes c on c.code_ambassadeur = a.code
group by a.code, a.prenom, a.nom
order by places_vendues desc;

-- Bilan de la billetterie
create view public.bilan_billetterie with (security_invoker = on) as
select statut, count(*) as commandes, sum(quantite) as places, sum(coalesce(montant_paye, montant_total)) as montant
from public.commandes
group by statut;

-- Liste d'envoi newsletter (abonnés actifs)
create view public.newsletter_active with (security_invoker = on) as
select email, source, consentement_at from public.newsletter where desinscrit_at is null;

revoke all on public.classement_ambassadeurs, public.bilan_billetterie, public.newsletter_active from anon, authenticated;

-- =============================================================================
-- RGPD : durées de conservation (voir la politique de confidentialité du site)
-- À lancer à la main ou chaque nuit avec pg_cron (voir BASE-DE-DONNEES.md).
-- =============================================================================
create function public.purger_donnees() returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Commandes jamais payées : supprimées après 30 jours
  delete from public.commandes
   where statut in ('en_attente', 'annulee') and created_at < now() - interval '30 days';

  -- Commandes payées : anonymisées 1 an après le festival (montants gardés pour la comptabilité)
  update public.commandes
     set nom = 'anonymisé', email = 'anonymise@invalid.local', anonymisee_at = now()
   where anonymisee_at is null and now() > timestamptz '2028-05-31';

  -- Candidatures refusées : supprimées 6 mois après la décision
  delete from public.candidatures
   where statut = 'refusee' and coalesce(decision_at, created_at) < now() - interval '6 months';

  -- Candidatures et ambassadeurs : supprimés 1 an après le festival
  if now() > timestamptz '2028-05-31' then
    delete from public.candidatures;
    update public.commandes set code_ambassadeur = null where code_ambassadeur is not null;
    delete from public.ambassadeurs;
  end if;

  -- Désinscrits newsletter : supprimés après 30 jours (preuve de désinscription)
  delete from public.newsletter where desinscrit_at < now() - interval '30 days';
end $$;

revoke all on function public.purger_donnees() from public, anon, authenticated;
