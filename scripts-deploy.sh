#!/bin/sh
# Publie le site compilé sur la branche gh-pages (GitHub Pages).
# Le lien Stripe est lu dans .env (VITE_STRIPE_PAYMENT_LINK) au moment du build.
set -e
npm run build
touch dist/.nojekyll
REMOTE=$(git remote get-url origin)
cd dist
rm -rf .git
git init -q -b gh-pages
git add -A
git -c user.name="coolz33" -c user.email="coolz33@users.noreply.github.com" commit -qm "Déploiement du site"
git push -f "$REMOTE" gh-pages
rm -rf .git
echo "Site publié : https://coolz33.github.io/GrandAir/"
