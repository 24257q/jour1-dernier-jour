import { notFound } from "next/navigation";

/** Toute adresse inconnue affiche la page 404 traduite. */
export default function CatchAll() {
  notFound();
}
