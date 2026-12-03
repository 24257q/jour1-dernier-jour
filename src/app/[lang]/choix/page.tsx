import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.meta.choices };
}

export default async function ChoicesPage() {
  const { dict } = await getI18n();
  const c = dict.choices;
  return (
    <div className="page">
      <header className="max-w-3xl">
        <h1 className="page-title">{c.title}</h1>
        <p className="lede">{c.lede}</p>
      </header>

      <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-labelledby="toc-title" className="card p-5 lg:sticky lg:top-24">
          <h2 id="toc-title" className="text-sm font-semibold text-muted">
            {c.toc}
          </h2>
          <ol className="mt-3 space-y-1">
            {c.sections.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="flex gap-2.5 rounded-lg px-2 py-1.5 text-[0.9375rem] hover:bg-mist">
                  <span aria-hidden="true" className="tabular-nums text-brand">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="space-y-5">
          {c.sections.map((s, i) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="card card-pad scroll-mt-24">
              <p aria-hidden="true" className="text-sm font-semibold tabular-nums text-brand">
                {String(i + 1).padStart(2, "0")}
              </p>
              <h2 id={`${s.id}-title`} className="mt-1 text-xl font-semibold">
                {s.title}
              </h2>
              <ul className="mt-4 space-y-3">
                {s.points.map((p) => (
                  <li key={p} className="flex gap-3">
                    <span aria-hidden="true" className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    <span className="text-muted">{p}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p className="pt-4">
            <Link href="/login" className="btn btn-primary">
              {c.cta}
              <ArrowRight aria-hidden="true" size={17} className="rtl:-scale-x-100" />
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
