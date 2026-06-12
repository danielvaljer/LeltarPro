import "server-only";
import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import type { TokenType } from "@prisma/client";

/**
 * Egyszer használatos tokenek e-mail megerősítéshez és jelszó-visszaállításhoz.
 *
 * Biztonság: az adatbázisban CSAK a token SHA-256 hashe tárolódik. A nyers
 * (URL-be kerülő) token 256 bit entrópiájú véletlen érték, így a hash elég
 * (nem kell bcrypt). Így ha valaki kiolvasná a DB-t, nem tud belőle használható
 * linket előállítani.
 */

const TTL_PERCEK: Record<TokenType, number> = {
  EMAIL_VERIFY: 60 * 24, // 24 óra
  PASSWORD_RESET: 60, // 1 óra
};

function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

/**
 * Létrehoz egy tokent az adott e-mailhez/típushoz, és visszaadja a NYERS tokent
 * (ezt kell az e-mailes linkbe tenni). Az azonos típusú korábbi tokeneket törli,
 * hogy mindig csak a legutóbbi link legyen érvényes.
 */
export async function createAuthToken(
  email: string,
  type: TokenType
): Promise<string> {
  const raw = randomBytes(32).toString("hex");
  const tokenHash = hashToken(raw);
  const expires = new Date(Date.now() + TTL_PERCEK[type] * 60 * 1000);

  // Takarítás: a lejárt tokenek (bármely fiókhoz) és az azonos típusú korábbiak
  // törlése. A verify-tokenek a lejáratig megmaradnak (lásd verifyEmailToken),
  // ezért itt szabadulunk meg az elavult soroktól.
  await prisma.authToken.deleteMany({
    where: { OR: [{ email, type }, { expires: { lt: new Date() } }] },
  });
  await prisma.authToken.create({ data: { email, tokenHash, type, expires } });

  return raw;
}

/**
 * Beváltja a nyers tokent: ha érvényes és nem járt le, törli (egyszer használatos)
 * és visszaadja a hozzá tartozó e-mail címet. Lejárt/ismeretlen token esetén null.
 */
export async function consumeAuthToken(
  raw: string,
  type: TokenType
): Promise<string | null> {
  if (!raw) return null;
  const tokenHash = hashToken(raw);

  const record = await prisma.authToken.findUnique({ where: { tokenHash } });
  if (!record || record.type !== type) return null;

  // Egyszer használatos: minden esetben töröljük (lejárt is takarítódik)
  await prisma.authToken.delete({ where: { id: record.id } }).catch(() => null);

  if (record.expires.getTime() < Date.now()) return null;
  return record.email;
}

/**
 * Megnézi, hogy egy token érvényes-e, anélkül hogy beváltaná (pl. a reset oldal
 * betöltésekor, hogy eldöntsük, mutassuk-e a jelszó-űrlapot).
 */
export async function peekAuthToken(
  raw: string,
  type: TokenType
): Promise<string | null> {
  if (!raw) return null;
  const record = await prisma.authToken.findUnique({
    where: { tokenHash: hashToken(raw) },
  });
  if (!record || record.type !== type) return null;
  if (record.expires.getTime() < Date.now()) return null;
  return record.email;
}
