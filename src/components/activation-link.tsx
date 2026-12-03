"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Copy } from "lucide-react";
import { useI18n } from "@/i18n/client";

const noop = () => () => {};

/** Affiche le lien d'activation complet et permet de le copier. */
export function ActivationLink({ token, name }: { token: string; name: string }) {
  const { dict, format } = useI18n();
  const path = `/activation/${token}`;
  // L'adresse du site n'est connue que dans le navigateur.
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const url = `${origin}${path}`;
  const [copied, setCopied] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        readOnly
        dir="ltr"
        value={url}
        aria-label={format(dict.accounts.linkOf, { name })}
        onFocus={(e) => e.currentTarget.select()}
        className="!mt-0 !w-auto min-w-0 flex-1 bg-surface-2 font-mono text-sm"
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
        {copied ? <Check aria-hidden="true" size={15} /> : <Copy aria-hidden="true" size={15} />}
        {dict.common.copy}
        <span className="sr-only"> {format(dict.accounts.copyOf, { name })}</span>
      </button>
      <span role="status" className="text-sm font-medium text-brand">
        {copied ? dict.common.copied : ""}
      </span>
    </div>
  );
}
