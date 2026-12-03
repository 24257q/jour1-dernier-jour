/** Parcours d'accueil guidé du nouvel arrivant (élément 3 du défi). Textes : dictionnaires i18n. */
export const ONBOARDING_KEYS = ["login", "mfa", "equipment", "charter", "manager"] as const;
export type OnboardingKey = (typeof ONBOARDING_KEYS)[number];
