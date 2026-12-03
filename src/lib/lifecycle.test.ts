import { test } from "node:test";
import assert from "node:assert/strict";
import { computeDeadlines, lifecycleSteps, RETENTION_DAYS } from "./lifecycle";

const DAY = 24 * 60 * 60 * 1000;
const at = (iso: string) => new Date(iso);

test("la durée de conservation fixe la date de suppression", () => {
  const closeAt = at("2026-12-10T00:00:00Z");
  assert.equal(RETENTION_DAYS.STANDARD, 30);
  assert.equal(RETENTION_DAYS.LONG, 90);
  const std = computeDeadlines(closeAt, "STANDARD");
  const long = computeDeadlines(closeAt, "LONG");
  assert.equal(std.deleteAt.getTime(), closeAt.getTime() + 30 * DAY);
  assert.equal(long.deleteAt.getTime(), closeAt.getTime() + 90 * DAY);
  // La boîte mail est surveillée pendant toute la conservation.
  assert.equal(long.mailboxWatchUntil.getTime(), long.deleteAt.getTime());
});

const base = {
  status: "SCHEDULED" as const,
  closeAt: at("2026-12-10T00:00:00Z"),
  deleteAt: at("2027-01-09T00:00:00Z"),
  reminderSentAt: null,
  deletionReminderSentAt: null,
};

test("rien à faire longtemps avant la fermeture", () => {
  assert.deepEqual(lifecycleSteps(base, at("2026-12-01T00:00:00Z")), []);
});

test("rappel 3 jours avant la fermeture, envoyé une seule fois", () => {
  assert.deepEqual(lifecycleSteps(base, at("2026-12-07T12:00:00Z")), ["CLOSE_REMINDER"]);
  const reminded = { ...base, reminderSentAt: at("2026-12-07T12:00:00Z") };
  assert.deepEqual(lifecycleSteps(reminded, at("2026-12-08T12:00:00Z")), []);
});

test("à la date prévue, le compte est fermé (avec le rappel s'il a été manqué)", () => {
  assert.deepEqual(lifecycleSteps(base, at("2026-12-10T08:00:00Z")), ["CLOSE_REMINDER", "CLOSE"]);
});

test("rappel 7 jours avant la suppression définitive", () => {
  const closed = { ...base, status: "CLOSED" as const, reminderSentAt: base.closeAt };
  assert.deepEqual(lifecycleSteps(closed, at("2026-12-20T00:00:00Z")), []);
  assert.deepEqual(lifecycleSteps(closed, at("2027-01-03T00:00:00Z")), ["DELETE_REMINDER"]);
});

test("à l'échéance, les données sont supprimées", () => {
  const closed = {
    ...base,
    status: "CLOSED" as const,
    reminderSentAt: base.closeAt,
    deletionReminderSentAt: at("2027-01-02T00:00:00Z"),
  };
  assert.deepEqual(lifecycleSteps(closed, at("2027-01-09T00:00:01Z")), ["DELETE"]);
});

test("un départ annulé ou déjà supprimé ne déclenche plus rien", () => {
  const far = at("2030-01-01T00:00:00Z");
  assert.deepEqual(lifecycleSteps({ ...base, status: "CANCELLED" }, far), []);
  assert.deepEqual(lifecycleSteps({ ...base, status: "DELETED" }, far), []);
});
