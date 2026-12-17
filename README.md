# Grand Air 2027 — site du festival

Site one page du festival **Grand Air** (29 + 30 mai 2027, Lyon) — association Les Pieds sur Terre.
Conçu par l'agence ÉCHO.

- React + Vite + Tailwind CSS, composants [Magic UI](https://magicui.design)
- Défilement fluide (Lenis), parallaxe (Motion)
- Billetterie avec code ambassadeur, newsletter et paiement **Stripe Payment Link** (voir [STRIPE.md](STRIPE.md))
- Plan du site interactif (accueil, poste de secours, toilettes, points d'eau, accès PMR)
- Programme ambassadeurs avec questionnaire de candidature

## Lancer en local
```bash
npm install
npm run dev
```

## Mise en ligne (GitHub Pages)
```bash
npm run deploy
```
Compile le site et le publie sur la branche `gh-pages`.
Dans **Settings → Pages** du dépôt : source **Deploy from a branch**, branche **gh-pages**, dossier **/ (root)**.
Site : https://coolz33.github.io/GrandAir/

> Photos d'ambiance et horaires détaillés : propositions de maquette, à valider avec l'organisation.
