import type { RequestStatus } from "@/generated/prisma/enums";

/**
 * Le statut est toujours écrit en toutes lettres : la couleur n'est qu'un
 * complément (critère WCAG 1.4.1, ne pas transmettre l'information par la
 * couleur seule). Couples de couleurs au contraste AA.
 */
export const REQUEST_STATUS_INFO: Record<RequestStatus, { label: string; className: string }> = {
  SUBMITTED: { label: "Envoyée", className: "bg-[#eef0f1] text-[#33434a] border-[#8a979b]" },
  IN_REVIEW: { label: "En cours", className: "bg-[#e3eef8] text-[#1b4a73] border-[#5d8fbb]" },
  PAUSED: { label: "En pause", className: "bg-warn-wash text-warn-ink border-[#c99a1c]" },
  APPROVED: { label: "Validée", className: "bg-primary-wash text-primary-deep border-primary" },
  REJECTED: { label: "Refusée", className: "bg-danger-wash text-[#7a1c14] border-danger" },
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  const info = REQUEST_STATUS_INFO[status];
  return (
    <span
      className={`badge ${info.className}`}
    >
      {info.label}
    </span>
  );
}
