import type { RequestStatus } from "@/generated/prisma/enums";

/**
 * Le statut est toujours écrit en toutes lettres : la couleur n'est qu'un
 * complément (critère WCAG 1.4.1, ne pas transmettre l'information par la
 * couleur seule). Couples de couleurs au contraste AA.
 */
export const REQUEST_STATUS_INFO: Record<RequestStatus, { label: string; className: string }> = {
  SUBMITTED: { label: "Envoyée", className: "bg-slate-100 text-slate-800 border-slate-400" },
  IN_REVIEW: { label: "En cours", className: "bg-blue-50 text-blue-800 border-blue-400" },
  PAUSED: { label: "En pause", className: "bg-amber-50 text-amber-900 border-amber-500" },
  APPROVED: { label: "Validée", className: "bg-green-50 text-green-800 border-green-500" },
  REJECTED: { label: "Refusée", className: "bg-red-50 text-red-800 border-red-400" },
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  const info = REQUEST_STATUS_INFO[status];
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-sm font-medium ${info.className}`}
    >
      {info.label}
    </span>
  );
}
