import type { Role } from "@/generated/prisma/enums";

/** Ordre d'affichage des rôles (de la demande à l'utilisation). Libellés : dictionnaires i18n. */
export const ROLE_ORDER: Role[] = ["HR", "ADMIN", "IT", "MANAGER", "EMPLOYEE"];
