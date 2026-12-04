import "server-only";
import { cookies, headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { mailConfigured, sendMail } from "@/lib/mail";
import { DEFAULT_LOCALE, LOCALE_COOKIE, dirOf, isLocale, type Locale } from "@/i18n/config";
import { DICTIONARIES } from "@/i18n/server";
import { createTranslator } from "@/i18n/translate";

/** Adresse publique du site : APP_URL si elle est définie, sinon l'hôte de la requête. */
async function siteOrigin() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Langue de la personne qui déclenche l'envoi (cookie « lang »). */
async function senderLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function render(locale: Locale, kind: "welcome" | "reset", v: { name: string; email: string; url: string; expires: Date }) {
  const t = createTranslator(DICTIONARIES[locale], locale);
  const m = t.dict.mail;
  const app = t.dict.meta.app;
  const subject = t.format(kind === "welcome" ? m.welcomeSubject : m.resetSubject, { name: v.name });
  const intro = t.format(kind === "welcome" ? m.welcomeText : m.resetText, { app, email: v.email });
  const expires = t.format(m.expires, { date: v.expires.toISOString() });
  const hello = t.format(m.hello, { name: v.name });

  const text = [hello, "", intro, "", `${m.button} : ${v.url}`, "", expires, m.ignore, "", `— ${app}`].join("\n");

  const dir = dirOf(locale);
  const align = dir === "rtl" ? "right" : "left";
  const html = `<!doctype html>
<html lang="${locale}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(subject)}</title></head>
<body style="margin:0;background:#f3f6f5;font-family:Segoe UI,Tahoma,Arial,sans-serif;color:#0b1f26">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f6f5;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #dfe7e4;border-radius:16px;text-align:${align}" dir="${dir}">
<tr><td style="background:#0b1f26;border-radius:16px 16px 0 0;padding:20px 28px;color:#ffffff;font-weight:600;font-size:16px">
<span style="display:inline-block;width:10px;height:10px;border-radius:5px;background:#f5c042;margin-${dir === "rtl" ? "left" : "right"}:8px"></span>${esc(app)}</td></tr>
<tr><td style="padding:28px">
<p style="margin:0 0 12px;font-size:18px;font-weight:600">${esc(hello)}</p>
<p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#475a60">${esc(intro)}</p>
<p style="margin:0 0 24px"><a href="${esc(v.url)}" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:10px">${esc(m.button)}</a></p>
<p style="margin:0 0 8px;font-size:13px;color:#475a60">${esc(expires)}</p>
<p style="margin:0 0 20px;font-size:13px;color:#475a60">${esc(m.ignore)}</p>
<p style="margin:0;font-size:12px;color:#6f8287">${esc(m.copy)}<br><span dir="ltr" style="word-break:break-all">${esc(v.url)}</span></p>
</td></tr></table></td></tr></table></body></html>`;
  return { subject, text, html };
}

/**
 * Envoie le lien d'activation (ou de réinitialisation) d'un compte par e-mail
 * et enregistre le résultat sur le compte, pour l'afficher aux RH et à l'admin.
 * Ne lève jamais d'erreur : un échec d'envoi ne doit pas annuler la validation.
 */
export async function deliverActivationLink(userId: string, kind: "welcome" | "reset", to?: string | null) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true, activationToken: true, activationExpires: true },
  });
  if (!user?.activationToken || !user.activationExpires) return;
  const recipient = to || user.email;

  if (!mailConfigured()) {
    await prisma.user.update({
      where: { id: userId },
      data: { activationEmailTo: recipient, activationEmailSentAt: null, activationEmailError: "not_configured" },
    });
    return;
  }

  try {
    const url = `${await siteOrigin()}/activation/${user.activationToken}`;
    const mail = render(await senderLocale(), kind, { name: user.name, email: user.email, url, expires: user.activationExpires });
    await sendMail({ to: recipient, ...mail });
    await prisma.user.update({
      where: { id: userId },
      data: { activationEmailTo: recipient, activationEmailSentAt: new Date(), activationEmailError: null },
    });
  } catch (e) {
    // Le détail technique reste dans les journaux du serveur, jamais dans l'interface.
    console.error("Envoi du lien d'activation impossible :", e instanceof Error ? e.message : e);
    await prisma.user.update({
      where: { id: userId },
      data: { activationEmailTo: recipient, activationEmailSentAt: null, activationEmailError: "failed" },
    });
  }
}
