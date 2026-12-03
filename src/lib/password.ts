import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/**
 * Mots de passe hachés avec scrypt (module natif de Node, sans dépendance).
 * Format stocké : scrypt$<sel en base64>$<empreinte en base64>.
 * Le mot de passe en clair n'est jamais enregistré.
 */

const KEY_LENGTH = 64;
export const PASSWORD_MIN_LENGTH = 10;

/** Verrouillage après plusieurs échecs, pour freiner les essais en série. */
export const MAX_FAILED_LOGINS = 5;
export const LOCK_MINUTES = 15;
/** Durée de validité d'un lien d'activation. */
export const ACTIVATION_DAYS = 7;

function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, KEY_LENGTH, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

// Empreinte factice : le temps de réponse est le même, que le compte existe ou non.
const DUMMY_HASH = `scrypt$${Buffer.alloc(16).toString("base64")}$${Buffer.alloc(KEY_LENGTH).toString("base64")}`;

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string | null | undefined) {
  const [scheme, saltB64, keyB64] = (stored ?? DUMMY_HASH).split("$");
  if (scheme !== "scrypt" || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64");
  const actual = await derive(password, Buffer.from(saltB64, "base64"));
  const same = actual.length === expected.length && timingSafeEqual(actual, expected);
  return same && stored != null;
}

/** Jeton aléatoire pour un lien d'activation (256 bits, sûr dans une URL). */
export function newActivationToken() {
  return randomBytes(32).toString("base64url");
}
