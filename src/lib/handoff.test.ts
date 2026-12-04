import { test } from "node:test";
import assert from "node:assert/strict";
import { currentStage, holderOf, levelAfter, nudgeDue, nudgeRecipients, STAGE_DAYS, timing } from "./handoff";

const DAY = 24 * 60 * 60 * 1000;
const since = new Date("2026-12-01T09:00:00Z");
const after = (days: number) => new Date(since.getTime() + days * DAY);

test("chaque état ouvert attend une action, les dossiers terminés n'attendent personne", () => {
  assert.equal(currentStage("SUBMITTED", false), "TAKE_CHARGE");
  assert.equal(currentStage("IN_REVIEW", false), "DECIDE");
  assert.equal(currentStage("PAUSED", false), "UNPAUSE");
  assert.equal(currentStage("APPROVED", false), "ACTIVATE");
  assert.equal(currentStage("APPROVED", true), null);
  assert.equal(currentStage("REJECTED", false), null);
});

test("la main est à une personne nommée quand on la connaît, sinon à l'équipe", () => {
  assert.deepEqual(holderOf("TAKE_CHARGE", {}), { role: "ADMIN", userId: null });
  assert.deepEqual(holderOf("DECIDE", { reviewer: { id: "a1", role: "ADMIN" } }), { role: "ADMIN", userId: "a1" });
  assert.deepEqual(holderOf("UNPAUSE", { pausedBy: { id: "i1", role: "IT" } }), { role: "IT", userId: "i1" });
  assert.deepEqual(holderOf("UNPAUSE", {}), { role: "IT", userId: null });
  assert.deepEqual(holderOf("ACTIVATE", { employeeId: "e1" }), { role: "EMPLOYEE", userId: "e1" });
});

test("l'échéance dépend de l'action, le retard se compte en jours entamés", () => {
  const t = timing("DECIDE", since, after(1));
  assert.equal(t.dueAt.getTime(), after(STAGE_DAYS.DECIDE).getTime());
  assert.equal(t.overdue, false);
  assert.equal(t.lateDays, 0);
  const late = timing("DECIDE", since, after(2.5));
  assert.equal(late.overdue, true);
  assert.equal(late.lateDays, 1);
});

test("relance après le délai, alerte après deux fois le délai, une seule fois chacune", () => {
  const sla = STAGE_DAYS.TAKE_CHARGE;
  assert.equal(nudgeDue("TAKE_CHARGE", since, 0, after(sla * 0.5)), null);
  assert.equal(nudgeDue("TAKE_CHARGE", since, 0, after(sla * 1.5)), "REMIND");
  assert.equal(nudgeDue("TAKE_CHARGE", since, 1, after(sla * 1.5)), null);
  assert.equal(nudgeDue("TAKE_CHARGE", since, 1, after(sla * 2.5)), "ESCALATE");
  assert.equal(nudgeDue("TAKE_CHARGE", since, 2, after(sla * 10)), null);
  // Dossier oublié depuis longtemps, jamais relancé : on alerte directement.
  assert.equal(nudgeDue("TAKE_CHARGE", since, 0, after(sla * 3)), "ESCALATE");
  assert.equal(levelAfter("REMIND"), 1);
  assert.equal(levelAfter("ESCALATE"), 2);
});

test("une pause longue (budget) a droit à plus de temps qu'une prise en charge", () => {
  assert.equal(nudgeDue("UNPAUSE", since, 0, after(3)), null);
  assert.ok(STAGE_DAYS.UNPAUSE > STAGE_DAYS.TAKE_CHARGE);
});

test("les bonnes personnes sont relancées", () => {
  const base = { requesterId: "hr", managerId: "mgr" };
  // Personne nommée
  assert.deepEqual(nudgeRecipients("DECIDE", "REMIND", { ...base, holder: { role: "ADMIN", userId: "a1" } }), {
    users: ["a1"],
    roles: [],
  });
  // Équipe entière
  assert.deepEqual(nudgeRecipients("TAKE_CHARGE", "REMIND", { ...base, holder: { role: "ADMIN", userId: null } }), {
    users: [],
    roles: ["ADMIN"],
  });
  // Activation : le nouvel arrivant ne peut pas se connecter, on relance les RH
  assert.deepEqual(nudgeRecipients("ACTIVATE", "REMIND", { ...base, holder: { role: "EMPLOYEE", userId: "e1" } }), {
    users: ["hr"],
    roles: [],
  });
  // Alerte : la personne, plus les RH, le manager et les administrateurs
  assert.deepEqual(nudgeRecipients("UNPAUSE", "ESCALATE", { ...base, holder: { role: "IT", userId: "i1" } }), {
    users: ["i1", "hr", "mgr"],
    roles: ["ADMIN"],
  });
});
