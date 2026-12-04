import "server-only";
import nodemailer from "nodemailer";

/**
 * Envoi d'e-mails par SMTP (Gmail, Outlook, Brevo, Mailjet… au choix).
 * Configuration uniquement par variables d'environnement, jamais dans le code :
 *   SMTP_HOST, SMTP_PORT (465 = TLS direct, 587 = STARTTLS), SMTP_USER, SMTP_PASS,
 *   MAIL_FROM (facultatif, par défaut SMTP_USER).
 * Sans configuration, aucun e-mail ne part : l'application affiche alors le
 * lien à copier, comme avant.
 */

export function mailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

let transport: nodemailer.Transporter | null = null;

function getTransport() {
  if (!transport) {
    const port = Number(process.env.SMTP_PORT ?? 465);
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }
  return transport;
}

export async function sendMail(message: { to: string; subject: string; text: string; html: string }) {
  await getTransport().sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    ...message,
  });
}
