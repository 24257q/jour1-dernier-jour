import type { Role } from "@/generated/prisma/enums";

/** Libellés et descriptions des rôles, affichés dans l'interface. */
export const ROLE_INFO: Record<Role, { label: string; description: string }> = {
  HR: {
    label: "Ressources humaines",
    description: "Demande la création des comptes et planifie les départs.",
  },
  ADMIN: {
    label: "Administrateur",
    description: "Valide, refuse ou met en pause les demandes de compte.",
  },
  IT: {
    label: "Informatique",
    description: "Prépare le matériel et peut suspendre une demande (budget).",
  },
  MANAGER: {
    label: "Manager",
    description: "Reçoit le récapitulatif d'activation et les rappels de départ.",
  },
  EMPLOYEE: {
    label: "Collaborateur",
    description: "Suit son onboarding et consulte son compte.",
  },
};

/** Ordre d'affichage des rôles (de la demande à l'utilisation). */
export const ROLE_ORDER: Role[] = ["HR", "ADMIN", "IT", "MANAGER", "EMPLOYEE"];
