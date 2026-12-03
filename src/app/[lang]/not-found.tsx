import Link from "next/link";
import { getI18n } from "@/i18n/server";

export default async function NotFound() {
  const { dict } = await getI18n();
  return (
    <div className="page-narrow py-24 text-center">
      <p aria-hidden="true" className="tracking-display text-7xl font-bold text-brand">404</p>
      <h1 className="page-title mt-4">{dict.notFound.title}</h1>
      <p className="lede mx-auto">{dict.notFound.text}</p>
      <Link href="/" className="btn btn-primary mt-8">
        {dict.notFound.back}
      </Link>
    </div>
  );
}
