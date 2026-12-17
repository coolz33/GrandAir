# Base de données Grand Air (Supabase)

La base enregistre :

| Table | Contenu |
|---|---|
| `commandes` | Chaque réservation : référence `GA27-XXXXXX`, nom, e-mail, nombre de billets, prix (12 € ou 10 € avec code), code ambassadeur, statut (`en_attente` → `payee` / `annulee` / `remboursee`), montant réellement payé |
| `newsletter` | Les e-mails qui ont coché la case newsletter, avec la date du consentement |
| `candidatures` | Les questionnaires « Devenir ambassadeur » |
| `ambassadeurs` | Les 20 ambassadeurs retenus et leur code de vente (`GA-PRENOM`) |

Et 3 vues de suivi : `classement_ambassadeurs`, `bilan_billetterie`, `newsletter_active`.

**Sécurité.** Le site ne peut ni lire ni modifier les tables : il ne peut qu'appeler 3 fonctions qui vérifient tout. Le prix est recalculé par la base. Seul le webhook Stripe, qui détient la clé secrète, peut marquer une commande comme payée.

Tant que rien n'est configuré, le site tourne en **mode démo** : rien n'est enregistré.

---

## 1. Créer le projet Supabase (5 min)

1. Crée un compte sur [supabase.com](https://supabase.com) (offre gratuite), puis **New project**.
2. **Région : choisis `West EU (Paris)` ou `Central EU (Frankfurt)`**. C'est obligatoire pour la politique RGPD du site, qui annonce un hébergement dans l'UE.
3. Ouvre **SQL Editor → New query**, colle tout le fichier `supabase/schema.sql`, puis clique sur **Run**.

## 2. Brancher le site

Dans **Project Settings → API Keys**, copie :

- **Project URL** (`https://xxxx.supabase.co`) ;
- la clé **publishable** (`sb_publishable_…`), ou la clé **anon** sur les anciens projets.

> ⚠️ Ne copie **jamais** la clé `secret` / `service_role` dans le site.

Crée un fichier `.env` à la racine de `grand-air-site/`. Il n'est jamais envoyé sur GitHub.

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_KEY=sb_publishable_xxxx
VITE_CONTACT_EMAIL=adresse-de-l-association@exemple.fr
VITE_STRIPE_PAYMENT_LINK=https://buy.stripe.com/test_xxxx
```

Puis republie avec `npm run deploy`.

## 3. Ajouter les ambassadeurs retenus

Dans **Table Editor → ambassadeurs → Insert row**, ou avec une requête SQL :

```sql
insert into ambassadeurs (code, prenom, nom, email)
values ('GA-CAMILLE', 'Camille', 'Dupont', 'camille@exemple.fr');
```

La base refuse un 21ᵉ ambassadeur actif. **Crée le même code en code promo dans Stripe** (voir `STRIPE.md`) pour que la réduction s'applique aussi au paiement.

Pour suivre les candidatures, ouvre **Table Editor → candidatures**. Passe `statut` à `validee` ou `refusee` et remplis `decision_at` : cette date déclenche la suppression automatique 6 mois plus tard.

## 4. Passer les commandes en « payée » (webhook Stripe)

Il faut installer la [CLI Supabase](https://supabase.com/docs/guides/cli) (`brew install supabase/tap/supabase`), puis lancer :

```bash
supabase login
supabase link --project-ref xxxx            # l'identifiant du projet, visible dans l'URL
supabase functions deploy stripe-webhook --no-verify-jwt
supabase secrets set STRIPE_SECRET_KEY=sk_test_xxxx STRIPE_WEBHOOK_SECRET=whsec_xxxx
```

Ensuite, dans **Stripe → Développeurs → Webhooks → Ajouter un endpoint** :

- **URL** : `https://xxxx.supabase.co/functions/v1/stripe-webhook`
- **Événements** : `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`
- Copie le **Signing secret** (`whsec_…`) dans la commande `supabase secrets set` ci-dessus.

Pour tester, fais un achat avec la carte de test `4242 4242 4242 4242`. La commande doit passer à `payee` dans **Table Editor → commandes**.

## 5. Back office de l'équipe

Le back office est en ligne sur **https://coolz33.github.io/GrandAir/admin.html**. La page n'est pas liée depuis le site et n'est pas indexée par les moteurs de recherche.

Il permet de :

- suivre les commandes ;
- valider ou refuser les candidatures, ce qui crée l'ambassadeur et son code ;
- activer ou désactiver un code ambassadeur ;
- exporter la newsletter ;
- répondre aux demandes RGPD (export et effacement) et lancer la purge.

Sans base branchée, il s'ouvre en **mode démo** avec des données fictives.

**Mise en place, une seule fois :**

1. Dans **SQL Editor**, exécute `supabase/backoffice.sql` (après `schema.sql`).
2. Dans **Authentication → Sign In / Providers**, désactive **Allow new users to sign up**. Seule l'équipe doit avoir un compte.
3. Dans **Authentication → Users → Add user**, crée un compte (e-mail + mot de passe) pour chaque membre de l'équipe.
4. Ajoute chaque membre à l'équipe :
   ```sql
   insert into equipe (user_id, email)
   select id, email from auth.users where email = 'prenom@exemple.fr';
   ```
   Un compte qui n'est pas dans `equipe` ne voit **aucune** donnée, même connecté.
5. Dans **Authentication → URL Configuration**, ajoute `https://coolz33.github.io/GrandAir/admin.html` aux Redirect URLs (pour « Mot de passe oublié »).

## 6. Suivre le festival en SQL

Dans **SQL Editor** :

```sql
select * from bilan_billetterie;          -- places vendues, montants, par statut
select * from classement_ambassadeurs;    -- qui a vendu le plus
select * from newsletter_active;          -- liste d'envoi (exportable en CSV)
```

## 7. RGPD : purge automatique

La fonction `purger_donnees()` applique les durées annoncées dans la politique de confidentialité du site :

- commandes non payées : supprimées après 30 jours ;
- commandes payées : anonymisées 1 an après le festival ;
- candidatures refusées : supprimées 6 mois après la décision ;
- candidatures, ambassadeurs et codes : supprimés 1 an après le festival ;
- désinscrits de la newsletter : supprimés 30 jours après la désinscription.

Pour la lancer chaque nuit, active l'extension **pg_cron** (Database → Extensions), puis exécute :

```sql
select cron.schedule('purge-rgpd', '0 3 * * *', 'select public.purger_donnees()');
```

**Demande d'effacement** reçue par e-mail :

```sql
delete from commandes    where lower(email) = lower('personne@exemple.fr') and statut <> 'payee';
delete from newsletter   where lower(email) = lower('personne@exemple.fr');
delete from candidatures where lower(email) = lower('personne@exemple.fr');
```

Les commandes payées sont anonymisées au lieu d'être supprimées, car elles servent de pièces comptables.

**Désinscription de la newsletter** :

```sql
update newsletter set desinscrit_at = now() where lower(email) = lower('personne@exemple.fr');
```
