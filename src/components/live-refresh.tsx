"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/i18n/client";

/**
 * Suivi en temps réel : relit les données du serveur toutes les quelques
 * secondes, uniquement quand l'onglet est visible. Les zones `aria-live` de
 * la page annoncent les changements aux lecteurs d'écran.
 * WCAG 2.2.2 : l'utilisateur peut suspendre la mise à jour automatique.
 */
export function LiveRefresh({ intervalMs = 5000 }: { intervalMs?: number }) {
  const router = useRouter();
  const { dict, format } = useI18n();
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
    <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
      <span className="inline-flex items-center gap-2">
        <span aria-hidden="true" className="relative flex h-2.5 w-2.5">
          {!paused && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-60" />}
          <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${paused ? "bg-line-strong" : "bg-brand"}`} />
        </span>
        {paused ? dict.live.off : format(dict.live.on, { s: intervalMs / 1000 })}
      </span>
      <button
        type="button"
        aria-pressed={paused}
        onClick={() => setPaused((p) => !p)}
        className="rounded-full border border-line-strong bg-surface px-3 py-1 text-[0.8125rem] font-semibold text-ink hover:border-ink"
      >
        {paused ? dict.live.resume : dict.live.pause}
        <span className="sr-only"> {dict.live.srSuffix}</span>
      </button>
    </div>
  );
}
