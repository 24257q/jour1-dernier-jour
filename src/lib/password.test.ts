import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword, newActivationToken } from "./password";

test("un mot de passe haché se vérifie, un autre non", async () => {
  const hash = await hashPassword("correct horse battery");
  assert.match(hash, /^scrypt\$/);
  assert.ok(!hash.includes("correct"));
  assert.equal(await verifyPassword("correct horse battery", hash), true);
  assert.equal(await verifyPassword("mauvais mot de passe", hash), false);
});

test("deux hachages du même mot de passe diffèrent (sel aléatoire)", async () => {
  assert.notEqual(await hashPassword("même mot"), await hashPassword("même mot"));
});

test("un compte sans mot de passe ne peut pas se connecter", async () => {
  assert.equal(await verifyPassword("", null), false);
  assert.equal(await verifyPassword("n'importe quoi", undefined), false);
});

test("les jetons d'activation sont longs et uniques", () => {
  const a = newActivationToken();
  assert.ok(a.length >= 43);
  assert.notEqual(a, newActivationToken());
});
