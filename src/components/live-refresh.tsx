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
    <div className="inline-flex items-center gap-1 rounded-full border border-line bg-surface p-1 ps-3 text-[0.8125rem] shadow-card">
      <span className={`inline-flex items-center gap-2 font-semibold ${paused ? "text-muted" : "text-ok"}`}>
        <span aria-hidden="true" className="relative flex h-2 w-2">
          {!paused && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-60" />}
          <span className={`relative inline-flex h-2 w-2 rounded-full ${paused ? "bg-line-strong" : "bg-ok"}`} />
        </span>
        {paused ? dict.live.off : format(dict.live.on, { s: intervalMs / 1000 })}
      </span>
      <button
        type="button"
        aria-pressed={paused}
        onClick={() => setPaused((p) => !p)}
        className="ms-1 inline-flex min-h-7 items-center rounded-full bg-sand px-3 font-medium text-ink hover:bg-line"
      >
        {paused ? dict.live.resume : dict.live.pause}
        <span className="sr-only"> {dict.live.srSuffix}</span>
      </button>
    </div>
  );
}
