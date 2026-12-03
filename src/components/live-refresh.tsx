"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Suivi en temps réel : relit les données du serveur toutes les quelques
 * secondes, uniquement quand l'onglet est visible (pas de requêtes inutiles).
 * Les zones `aria-live` de la page annoncent les changements aux lecteurs
 * d'écran.
 */
export function LiveRefresh({ intervalMs = 5000 }: { intervalMs?: number }) {
  const router = useRouter();

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const id = window.setInterval(tick, intervalMs);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [router, intervalMs]);

  return null;
}
