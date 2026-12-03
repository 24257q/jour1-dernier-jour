import { timingSafeEqual } from "node:crypto";
import { runLifecycle } from "@/lib/lifecycle-runner";

/**
 * Tâche quotidienne (Vercel Cron, voir vercel.json) : rappels, fermetures et
 * suppressions arrivés à échéance. Vercel envoie l'en-tête
 * `Authorization: Bearer <CRON_SECRET>` ; sans secret configuré, tout est refusé.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;

  const authorized =
    Boolean(secret) &&
    auth.length === expected.length &&
    timingSafeEqual(Buffer.from(auth), Buffer.from(expected));

  if (!authorized) {
    return Response.json({ error: "Non autorisé" }, { status: 401 });
  }

  const report = await runLifecycle();
  return Response.json({ ok: true, executed: report.length, report });
}
