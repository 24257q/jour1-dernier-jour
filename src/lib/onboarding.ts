/** Parcours d'accueil guidé du nouvel arrivant (élément 3 du défi). */
export type OnboardingStep = { key: string; title: string; description: string };

export function onboardingSteps(ctx: {
  email: string;
  managerName?: string | null;
  equipment: string[];
}): OnboardingStep[] {
  return [
    {
      key: "login",
      title: "Activer votre compte",
      description: `Votre identifiant est ${ctx.email}. Choisissez votre mot de passe grâce au lien d'activation transmis par les RH (étape cochée automatiquement).`,
    },
    {
      key: "mfa",
      title: "Activer la double authentification",
      description: "Installez une application d'authentification et associez-la à votre compte.",
    },
    {
      key: "equipment",
      title: "Récupérer votre matériel",
      description: ctx.equipment.length
        ? `Auprès de l'équipe IT : ${ctx.equipment.join(", ")}.`
        : "Aucun matériel n'a été demandé pour vous. Contactez l'IT si besoin.",
    },
    {
      key: "charter",
      title: "Lire la charte informatique",
      description: "Elle explique l'usage des outils, la sécurité et la protection des données.",
    },
    {
      key: "manager",
      title: "Rencontrer votre manager",
      description: ctx.managerName
        ? `Planifiez un premier échange avec ${ctx.managerName}.`
        : "Planifiez un premier échange avec votre manager.",
    },
  ];
}
