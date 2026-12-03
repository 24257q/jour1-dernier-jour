import { test } from "node:test";
import assert from "node:assert/strict";
import { availableActions, nextStatus, canPerform } from "./workflow";

test("l'admin prend en charge une demande envoyée", () => {
  assert.deepEqual(availableActions("SUBMITTED", "ADMIN"), ["START_REVIEW", "PAUSE"]);
  assert.equal(nextStatus("START_REVIEW"), "IN_REVIEW");
});

test("l'admin valide, refuse ou met en pause une demande en cours", () => {
  assert.deepEqual(availableActions("IN_REVIEW", "ADMIN"), ["APPROVE", "REJECT", "PAUSE"]);
});

test("l'IT peut mettre en pause (budget) mais pas valider", () => {
  assert.deepEqual(availableActions("IN_REVIEW", "IT"), ["PAUSE"]);
  assert.equal(canPerform("APPROVE", "IN_REVIEW", "IT"), false);
});

test("une demande en pause peut être reprise par l'admin ou l'IT", () => {
  assert.deepEqual(availableActions("PAUSED", "ADMIN"), ["RESUME"]);
  assert.deepEqual(availableActions("PAUSED", "IT"), ["RESUME"]);
  assert.equal(nextStatus("RESUME"), "IN_REVIEW");
});

test("RH, manager et collaborateur ne font que suivre la demande", () => {
  for (const role of ["HR", "MANAGER", "EMPLOYEE"] as const) {
    assert.deepEqual(availableActions("IN_REVIEW", role), []);
  }
});

test("une demande validée ou refusée est définitive", () => {
  for (const status of ["APPROVED", "REJECTED"] as const) {
    assert.deepEqual(availableActions(status, "ADMIN"), []);
    assert.deepEqual(availableActions(status, "IT"), []);
  }
});

test("on ne peut pas valider une demande qui n'a pas été prise en charge", () => {
  assert.equal(canPerform("APPROVE", "SUBMITTED", "ADMIN"), false);
});
