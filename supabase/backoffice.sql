-- =============================================================================
-- Grand Air 2027 · Back office (à lancer APRÈS schema.sql)
--
-- Donne à l'équipe connectée (Supabase Auth) l'accès aux données, et à elle
-- seule. Un compte qui n'est pas dans la table « equipe » ne voit rien.
--
-- Ajouter un membre (après l'avoir créé dans Authentication → Users) :
--   insert into equipe (user_id, email)
--   select id, email from auth.users where email = 'prenom@exemple.fr';
-- =============================================================================

create table public.equipe (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  created_at timestamptz not null default now()
);
alter table public.equipe enable row level security;

-- La personne connectée fait-elle partie de l'équipe ?
create function public.est_equipe() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipe where user_id = (select auth.uid()))
$$;
revoke all on function public.est_equipe() from public, anon;
grant execute on function public.est_equipe() to authenticated;

-- ---------------------------------------------------------------------------
-- Droits : l'équipe lit tout ; elle ne modifie que ce qui a du sens.
-- ---------------------------------------------------------------------------
grant select on public.equipe to authenticated;
grant select, delete on public.commandes, public.newsletter, public.candidatures to authenticated;
grant update (statut) on public.commandes to authenticated;
grant update (desinscrit_at) on public.newsletter to authenticated;
grant update (statut, decision_at, code_attribue) on public.candidatures to authenticated;
grant select, insert, update, delete on public.ambassadeurs to authenticated;
grant select on public.classement_ambassadeurs, public.bilan_billetterie, public.newsletter_active to authenticated;

create policy equipe_lit_equipe   on public.equipe       for select to authenticated using (public.est_equipe());
create policy equipe_commandes    on public.commandes    for all    to authenticated using (public.est_equipe()) with check (public.est_equipe());
create policy equipe_newsletter   on public.newsletter   for all    to authenticated using (public.est_equipe()) with check (public.est_equipe());
create policy equipe_candidatures on public.candidatures for all    to authenticated using (public.est_equipe()) with check (public.est_equipe());
create policy equipe_ambassadeurs on public.ambassadeurs for all    to authenticated using (public.est_equipe()) with check (public.est_equipe());

-- ---------------------------------------------------------------------------
-- Actions du back office (vérifient l'appartenance à l'équipe)
-- ---------------------------------------------------------------------------

-- Valide une candidature : crée l'ambassadeur avec son code (20 max).
create function public.valider_candidature(p_id uuid, p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.candidatures;
begin
  if not public.est_equipe() then raise exception 'Accès réservé à l''équipe'; end if;
  select * into c from public.candidatures where id = p_id for update;
  if not found then raise exception 'Candidature introuvable'; end if;
  insert into public.ambassadeurs (code, prenom, nom, email)
  values (upper(trim(p_code)), c.prenom, c.nom, c.email);
  update public.candidatures
     set statut = 'validee', decision_at = now(), code_attribue = upper(trim(p_code))
   where id = p_id;
end $$;

create function public.refuser_candidature(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.est_equipe() then raise exception 'Accès réservé à l''équipe'; end if;
  update public.candidatures set statut = 'refusee', decision_at = now() where id = p_id;
end $$;

-- RGPD · droit d'accès / portabilité : tout ce qu'on sait d'une adresse e-mail.
create function public.donnees_personne(p_email text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare e text := lower(trim(p_email));
begin
  if not public.est_equipe() then raise exception 'Accès réservé à l''équipe'; end if;
  return jsonb_build_object(
    'email', e,
    'exporte_le', now(),
    'commandes',    coalesce((select jsonb_agg(to_jsonb(c) - 'id') from public.commandes c where lower(c.email) = e), '[]'::jsonb),
    'newsletter',   coalesce((select jsonb_agg(to_jsonb(n) - 'id') from public.newsletter n where lower(n.email) = e), '[]'::jsonb),
    'candidatures', coalesce((select jsonb_agg(to_jsonb(k) - 'id') from public.candidatures k where lower(k.email) = e), '[]'::jsonb),
    'ambassadeur',  coalesce((select jsonb_agg(to_jsonb(a)) from public.ambassadeurs a where lower(a.email) = e), '[]'::jsonb)
  );
end $$;

-- RGPD · droit à l'effacement. Les commandes payées sont anonymisées
-- (pièces comptables), tout le reste est supprimé.
create function public.effacer_personne(p_email text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e text := lower(trim(p_email)); n1 int; n2 int; n3 int; n4 int; n5 int;
begin
  if not public.est_equipe() then raise exception 'Accès réservé à l''équipe'; end if;
  delete from public.commandes where lower(email) = e and statut <> 'payee'; get diagnostics n1 = row_count;
  update public.commandes set nom = 'anonymisé', email = 'anonymise@invalid.local', anonymisee_at = now()
   where lower(email) = e and statut = 'payee'; get diagnostics n2 = row_count;
  delete from public.newsletter where lower(email) = e; get diagnostics n3 = row_count;
  delete from public.candidatures where lower(email) = e; get diagnostics n4 = row_count;
  delete from public.ambassadeurs where lower(email) = e; get diagnostics n5 = row_count;
  return jsonb_build_object('commandes_supprimees', n1, 'commandes_anonymisees', n2, 'newsletter', n3, 'candidatures', n4, 'ambassadeurs', n5);
end $$;

-- Lance la purge des données arrivées en fin de conservation.
create function public.lancer_purge() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.est_equipe() then raise exception 'Accès réservé à l''équipe'; end if;
  perform public.purger_donnees();
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'public.valider_candidature(uuid, text)', 'public.refuser_candidature(uuid)',
    'public.donnees_personne(text)', 'public.effacer_personne(text)', 'public.lancer_purge()'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
