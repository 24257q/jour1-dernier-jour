import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { Loading } from "@/components/loading";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { getI18n } from "@/i18n/server";
import { RequestForm } from "./request-form";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.meta.newRequest };
}

async function NewRequestContent() {
  await requireUser(["HR"]);
  const managers = await prisma.user.findMany({
    where: { role: "MANAGER", status: "ACTIVE" },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  return <RequestForm managers={managers} />;
}

export default async function NewRequestPage() {
  const { dict } = await getI18n();
  return (
    <div className="page-narrow">
      <Link href="/demandes" className="link inline-flex items-center gap-1.5 text-sm">
        <ArrowLeft aria-hidden="true" size={15} className="rtl:-scale-x-100" />
        {dict.requests.back}
      </Link>
      <h1 className="page-title mt-5">{dict.form.title}</h1>
      <p className="lede">{dict.form.lede}</p>
      <Suspense fallback={<Loading label={dict.common.loading} />}>
        <NewRequestContent />
      </Suspense>
    </div>
  );
}
