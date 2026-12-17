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

/**
 * Base de données Supabase (voir BASE-DE-DONNEES.md).
 * URL du projet + clé publique (« publishable » ou « anon ») : elles peuvent
 * être publiques, la base n'autorise que 3 fonctions sécurisées.
 * Ne JAMAIS mettre ici la clé « secret » / « service_role ».
 * Laisse vide → le site fonctionne en mode démo, sans enregistrement.
 */
export const SUPABASE_URL: string = ((import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? "").replace(/\/$/, "")
export const SUPABASE_KEY: string = (import.meta.env.VITE_SUPABASE_KEY as string | undefined) ?? ""

/** Adresse de contact de l'association pour les demandes RGPD (à compléter). */
export const CONTACT_EMAIL: string = (import.meta.env.VITE_CONTACT_EMAIL as string | undefined) ?? ""
