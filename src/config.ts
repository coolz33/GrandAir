/**
 * Configuration du paiement Stripe (voir STRIPE.md).
 *
 * Le site est statique (GitHub Pages) : on utilise un Stripe Payment Link,
 * aucune clé secrète n'est jamais mise dans le code.
 * Renseigne VITE_STRIPE_PAYMENT_LINK dans le fichier .env (ou dans les
 * variables du déploiement), par ex. https://buy.stripe.com/test_XXXXXXXX
 * Laisse vide → la billetterie fonctionne en mode démo, sans paiement.
 */
export const STRIPE_PAYMENT_LINK: string = (import.meta.env.VITE_STRIPE_PAYMENT_LINK as string | undefined) ?? ""
