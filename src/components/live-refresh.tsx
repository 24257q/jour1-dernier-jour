"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Suivi en temps réel : relit les données du serveur toutes les quelques
 * secondes, uniquement quand l'onglet est visible. Les zones `aria-live` de
 * la page annoncent les changements aux lecteurs d'écran.
 * WCAG 2.2.2 (Mettre en pause, arrêter, masquer) : l'utilisateur peut
 * suspendre la mise à jour automatique.
 */
export function LiveRefresh({ intervalMs = 5000 }: { intervalMs?: number }) {
  const router = useRouter();
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const tick = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const id = window.setInterval(tick, intervalMs);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [router, intervalMs, paused]);

  return (
    <p className="flex flex-wrap items-center gap-3 text-sm text-muted">
      <span>
        {paused
          ? "Mise à jour automatique suspendue."
          : `Mise à jour automatique toutes les ${intervalMs / 1000} secondes.`}
      </span>
      <button
        type="button"
        aria-pressed={paused}
        onClick={() => setPaused((p) => !p)}
        className="rounded-md border border-border px-2.5 py-1 font-medium text-foreground hover:bg-slate-100"
      >
        {paused ? "Reprendre" : "Suspendre"}
        <span className="sr-only"> la mise à jour automatique</span>
      </button>
    </p>
  );
}
