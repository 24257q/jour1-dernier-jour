/**
 * Audit d'accessibilité automatisé (axe-core, WCAG 2.2 niveau AA).
 *
 * Parcourt chaque page avec chaque rôle et liste les violations.
 *   node scripts/a11y-audit.mjs [URL]   (par défaut http://localhost:3000)
 * Prérequis : Playwright et Chromium installés, application lancée avec les
 * données de démonstration (npm run db:seed).
 * Résultat : docs/a11y/rapport-axe.json et docs/a11y/rapport-axe.md
 */
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";

const BASE = process.argv[2] ?? "http://localhost:3000";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

const browser = await chromium.launch();
const results = [];

async function newPage(name) {
  const context = await browser.newContext();
  const page = await context.newPage();
  if (name) {
    await page.goto(`${BASE}/login`);
    await page.getByRole("button", { name: `Se connecter en tant que ${name}` }).click();
    await page.waitForURL("**/dashboard");
  }
  return page;
}

/** Attend la fin du chargement (contenus en <Suspense>) avant d'analyser. */
async function settle(page) {
  await page.waitForLoadState("networkidle");
  await page.locator("h1:visible").first().waitFor();
}

async function audit(page, label, url, before) {
  if (url) await page.goto(`${BASE}${url}`);
  await settle(page);
  if (before) await before(page);
  const { violations, passes } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  results.push({
    page: label,
    url: new URL(page.url()).pathname,
    passes: passes.length,
    violations: violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.map((n) => n.target.join(" ")),
    })),
  });
  const n = violations.length;
  console.log(`${n === 0 ? "✓" : "✗"} ${label} (${url ?? page.url()}) : ${passes.length} règles respectées, ${n} violation(s)`);
  for (const v of violations) console.log(`    - [${v.impact}] ${v.id} : ${v.help} (${v.nodes.length})`);
}

// --- Visiteur ---
const anon = await newPage();
await audit(anon, "Accueil", "/");
await audit(anon, "Connexion", "/login");
await audit(anon, "Nos choix", "/choix");

// --- RH ---
const hr = await newPage("Hugo RH");
await audit(hr, "Tableau de bord (RH)", "/dashboard");
await audit(hr, "Liste des demandes", "/demandes");
await audit(hr, "Nouvelle demande", "/demandes/nouvelle");
await audit(hr, "Nouvelle demande, erreurs affichées", null, async (p) => {
  await p.getByRole("button", { name: "Envoyer la demande" }).click();
  await p.locator("form [role=alert]").waitFor();
});
await audit(hr, "Départs (RH)", "/departs");

// --- Admin ---
const admin = await newPage("Alice Admin");
await audit(admin, "Tableau de bord (Admin)", "/dashboard");
await admin.goto(`${BASE}/demandes?statut=SUBMITTED`);
await settle(admin);
const href = await admin.locator("tbody a").first().getAttribute("href");
await audit(admin, "Suivi d'une demande (avec actions)", href);
await audit(admin, "Départs (Admin)", "/departs");

// --- Collaborateur ---
const yanis = await newPage("Yanis Nouveau");
await audit(yanis, "Tableau de bord (collaborateur)", "/dashboard");
await audit(yanis, "Mon accueil", "/onboarding");
const paul = await newPage("Paul Partant");
await audit(paul, "Tableau de bord (départ planifié)", "/dashboard");
await audit(yanis, "Page introuvable", "/demandes/inexistante");

await browser.close();

// --- Rapport ---
const total = results.reduce((s, r) => s + r.violations.length, 0);
await mkdir("docs/a11y", { recursive: true });
await writeFile("docs/a11y/rapport-axe.json", JSON.stringify({ date: new Date().toISOString(), tags: TAGS, results }, null, 2));
const md = [
  "# Audit d'accessibilité automatisé (axe-core)",
  "",
  `Normes vérifiées : ${TAGS.join(", ")}. Date : ${new Date().toLocaleString("fr-FR", { timeZone: "Europe/Paris" })}.`,
  "",
  "| Page | Règles respectées | Violations |",
  "|---|---|---|",
  ...results.map((r) => `| ${r.page} | ${r.passes} | ${r.violations.length === 0 ? "0 ✅" : r.violations.map((v) => `${v.id} (${v.impact})`).join(", ")} |`),
  "",
  `**Total : ${total} violation(s) sur ${results.length} pages.**`,
  "",
  "Un audit automatique ne remplace pas un test manuel : voir RAPPORT.md (navigation au clavier, lecteur d'écran).",
  "",
].join("\n");
await writeFile("docs/a11y/rapport-axe.md", md);
console.log(`\nTotal : ${total} violation(s) sur ${results.length} pages. Rapport : docs/a11y/rapport-axe.md`);
process.exit(total === 0 ? 0 : 1);
