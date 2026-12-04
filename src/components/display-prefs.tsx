"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { BookOpenText, Moon, SlidersHorizontal, Sun } from "lucide-react";
import { useDismiss } from "./header-client";

/**
 * Préférences d'affichage, mémorisées dans le navigateur et posées sur <html>
 * (data-theme, data-easy) par le script du layout avant le premier rendu.
 */
type Pref = { attr: "theme" | "easy"; on: string; off: string };
const DARK: Pref = { attr: "theme", on: "dark", off: "light" };
const EASY: Pref = { attr: "easy", on: "on", off: "off" };

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-easy"] });
  return () => obs.disconnect();
}

function usePref(pref: Pref) {
  const on = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset[pref.attr] === pref.on,
    () => false,
  );
  const toggle = () => {
    const next = on ? pref.off : pref.on;
    document.documentElement.dataset[pref.attr] = next;
    try {
      localStorage.setItem(pref.attr, next);
    } catch {}
  };
  return [on, toggle] as const;
}

/** Un interrupteur : bouton à deux états (aria-pressed), libellé toujours visible. */
function Switch({
  pressed,
  onClick,
  icon,
  label,
  hint,
}: {
  pressed: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start hover:bg-mist"
    >
      <span aria-hidden="true" className="text-brand">
        {icon}
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-[0.9375rem] font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <span
        aria-hidden="true"
        className={`relative h-6 w-10 shrink-0 rounded-full border-2 transition-colors ${
          pressed ? "border-brand bg-brand" : "border-line-strong bg-surface"
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full transition-all ${
            pressed ? "bg-on-brand end-0.5" : "bg-line-strong start-0.5"
          }`}
        />
      </span>
    </button>
  );
}

/** Menu « Affichage » de l'en-tête : mode sombre et lecture facile. */
export function DisplayMenu({ labels }: { labels: { menu: string; dark: string; easy: string; easyHint: string } }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const id = useId();
  const [dark, toggleDark] = usePref(DARK);
  const [easy, toggleEasy] = usePref(EASY);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        title={labels.menu}
        onClick={() => setOpen((o) => !o)}
        className="inline-grid h-9 w-9 place-items-center rounded-full border border-line text-ink hover:border-line-strong sm:h-10 sm:w-10"
      >
        <SlidersHorizontal aria-hidden="true" size={17} />
        <span className="sr-only">{labels.menu}</span>
      </button>
      {open && (
        <div
          id={id}
          className="absolute end-0 top-12 z-50 w-64 rounded-2xl border border-line bg-surface p-1.5 shadow-soft"
        >
          <Switch
            pressed={dark}
            onClick={toggleDark}
            icon={dark ? <Moon size={18} /> : <Sun size={18} />}
            label={labels.dark}
          />
          <Switch
            pressed={easy}
            onClick={toggleEasy}
            icon={<BookOpenText size={18} />}
            label={labels.easy}
            hint={labels.easyHint}
          />
        </div>
      )}
    </div>
  );
}

/** Interrupteur « Lecture facile » placé dans une page (connexion, activation, accueil). */
export function EasyToggle({ label, hint }: { label: string; hint: string }) {
  const [easy, toggleEasy] = usePref(EASY);
  return (
    <div className="inline-block rounded-2xl border border-line bg-surface p-1">
      <Switch pressed={easy} onClick={toggleEasy} icon={<BookOpenText size={18} />} label={label} hint={hint} />
    </div>
  );
}
