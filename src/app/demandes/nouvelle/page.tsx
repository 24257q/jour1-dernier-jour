import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { RequestForm } from "./request-form";

export const metadata: Metadata = { title: "Nouvelle demande – Jour 1 – Dernier jour" };

async function NewRequestContent() {
  await requireUser(["HR"]);
  const managers = await prisma.user.findMany({
    where: { role: "MANAGER", status: "ACTIVE" },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  return <RequestForm managers={managers} />;
}

export default function NewRequestPage() {
  return (
    <div className="page-narrow">
      <Link href="/demandes" className="text-sm link">
        Retour aux demandes
      </Link>
      <h1 className="page-title mt-4">Nouvelle demande de compte</h1>
      <p className="mt-2 text-muted">
        La demande sera envoyée à un administrateur pour validation. Vous pourrez
        suivre son avancement à tout moment.
      </p>
      <Suspense fallback={<Loading label="Chargement du formulaire…" />}>
        <NewRequestContent />
      </Suspense>
    </div>
  );
}
