"use client";

import { useState, useSyncExternalStore } from "react";

const noop = () => () => {};

/** Affiche le lien d'activation complet et permet de le copier. */
export function ActivationLink({ token, name }: { token: string; name: string }) {
  const path = `/activation/${token}`;
  // L'adresse du site n'est connue que dans le navigateur.
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const url = `${origin}${path}`;
  const [copied, setCopied] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        readOnly
        value={url}
        aria-label={`Lien d'activation de ${name}`}
        onFocus={(e) => e.currentTarget.select()}
        className="!mt-0 !w-auto min-w-0 flex-1 font-[inherit] text-sm"
      />
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 3000);
        }}
      >
        Copier<span className="sr-only"> le lien de {name}</span>
      </button>
      <span role="status" className="text-sm font-medium text-primary">
        {copied ? "Lien copié." : ""}
      </span>
    </div>
  );
}
