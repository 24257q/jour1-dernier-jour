import type { RequestStatus } from "@/generated/prisma/enums";

/**
 * Le statut est toujours écrit en toutes lettres : la couleur n'est qu'un
 * complément (WCAG 1.4.1). Le libellé est fourni déjà traduit.
 */
export const STATUS_TONE: Record<RequestStatus, string> = {
  SUBMITTED: "badge-neutral",
  IN_REVIEW: "badge-info",
  PAUSED: "badge-warn",
  APPROVED: "badge-ok",
  REJECTED: "badge-danger",
};

export const REQUEST_STATUSES: RequestStatus[] = ["SUBMITTED", "IN_REVIEW", "PAUSED", "APPROVED", "REJECTED"];

export function Badge({ tone, children }: { tone: string; children: React.ReactNode }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function Avatar({ name, className = "" }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <span aria-hidden="true" className={`avatar ${className}`}>
      {initials}
    </span>
  );
}
