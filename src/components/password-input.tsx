"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useI18n } from "@/i18n/client";

/** Champ mot de passe avec bouton « Afficher / Masquer » (accessible au clavier). */
export function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement> & { id: string }) {
  const { dict } = useI18n();
  const [visible, setVisible] = useState(false);
  const label = visible ? dict.common.hidePassword : dict.common.showPassword;
  return (
    <div className="relative">
      <input {...props} type={visible ? "text" : "password"} dir="ltr" className="pe-12" />
      <button
        type="button"
        aria-controls={props.id}
        aria-pressed={visible}
        aria-label={label}
        title={label}
        onClick={() => setVisible((v) => !v)}
        className="absolute end-1.5 top-[calc(50%+0.1875rem)] grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-mist hover:text-ink"
      >
        {visible ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
      </button>
    </div>
  );
}
