# Paiement Stripe — mise en place

La billetterie du site redirige vers un **Stripe Payment Link** : c'est la méthode adaptée à un site statique
(GitHub Pages). Aucune clé secrète n'est stockée dans le code. Tant qu'aucun lien n'est configuré,
la billetterie fonctionne en **mode démo** (pas de paiement).

> Commence toujours en **mode test** (interrupteur « Mode test » dans le tableau de bord Stripe).

## 1. Créer le produit
1. Tableau de bord Stripe → **Catalogue de produits** → **Ajouter un produit**.
2. Nom : `Soirée concerts Grand Air 2027 — samedi 29 mai, 19h–1h`.
3. Prix : **12,00 €**, paiement unique.

## 2. Codes ambassadeurs (place à 10 €)
1. **Coupons** → **Créer un coupon** : réduction **montant fixe 2,00 €**, applicable au produit ci-dessus,
   durée « une fois ».
2. Dans ce coupon → **Codes promotionnels** → crée **un code par ambassadeur**, au format `GA-PRENOM`
   (ex. `GA-CAMILLE`), 20 codes maximum.
3. Stripe compte les utilisations de chaque code : c'est le classement des ambassadeurs
   (ceux qui vendent le plus de places).

## 3. Créer le lien de paiement
1. **Liens de paiement** → **Nouveau** → choisis le produit.
2. Coche **Permettre aux clients d'ajuster la quantité** (1 à 10).
3. Coche **Autoriser les codes promotionnels**.
4. Option conseillée : **Collecter le consentement pour les e-mails promotionnels** (double sécurité RGPD
   pour la newsletter).
5. Onglet **Après le paiement** → **Ne pas afficher la page de confirmation** → rediriger vers :
   `https://coolz33.github.io/GrandAir/?paiement=ok`
6. Enregistre et copie l'URL du lien (`https://buy.stripe.com/test_...`).

## 4. Brancher le lien sur le site
- **En local** : copie `.env.example` en `.env` et colle l'URL dans `VITE_STRIPE_PAYMENT_LINK`, puis `npm run dev`.
- **Sur GitHub Pages** : garde l'URL dans `.env`, puis lance `npm run deploy` : le lien est intégré au site
  publié sur la branche `gh-pages`.

## Ce que le site envoie à Stripe
| Paramètre | Contenu |
|---|---|
| `prefilled_email` | l'e-mail saisi dans le panier |
| `prefilled_promo_code` | le code ambassadeur s'il est valide (`GA-XXXX`) |
| `client_reference_id` | `GA27-XXXXXX-Q2-NL1` : référence, quantité choisie, **NL1 = inscrit à la newsletter** |
| `locale` | `fr` |

> La quantité est reconfirmée par l'acheteur sur la page Stripe (un Payment Link ne peut pas la pré-remplir).

## Newsletter
Les inscrits sont les paiements dont la référence se termine par `NL1`
(Stripe → **Paiements** → exporter en CSV). Pour un envoi automatique vers un outil d'emailing
(Brevo, Mailchimp…), il faudra un petit connecteur (webhook ou Zapier/Make).

## Passer en production
Refais les étapes 1 à 3 en **mode live**, remplace la variable par le lien `https://buy.stripe.com/...` (sans `test_`).
Carte de test Stripe : `4242 4242 4242 4242`, date future, CVC au choix.
