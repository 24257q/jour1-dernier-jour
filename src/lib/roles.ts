import type { Role } from "@/generated/prisma/enums";

/** Libellés et descriptions des rôles, affichés dans l'interface. */
export const ROLE_INFO: Record<Role, { label: string; description: string }> = {
  HR: {
    label: "Ressources humaines",
    description: "Vous demandez la création des comptes et planifiez les départs.",
  },
  ADMIN: {
    label: "Administrateur",
    description: "Vous validez, refusez ou mettez en pause les demandes, et gérez les accès.",
  },
  IT: {
    label: "Informatique",
    description: "Vous préparez le matériel et pouvez suspendre une demande en attente de budget.",
  },
  MANAGER: {
    label: "Manager",
    description: "Vous suivez les arrivées et les départs de votre équipe.",
  },
  EMPLOYEE: {
    label: "Collaborateur",
    description: "Votre parcours, de l'accueil jusqu'au départ, au même endroit.",
  },
};

/** Ordre d'affichage des rôles (de la demande à l'utilisation). */
export const ROLE_ORDER: Role[] = ["HR", "ADMIN", "IT", "MANAGER", "EMPLOYEE"];
