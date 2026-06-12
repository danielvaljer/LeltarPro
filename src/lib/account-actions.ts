"use server";

import bcrypt from "bcryptjs";
import { auth, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import { createAuthToken, consumeAuthToken, peekAuthToken } from "@/lib/tokens";
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
  getBaseUrl,
} from "@/lib/email";

export type AccountFormState = { error?: string; success?: string } | null;

async function logNaplo(email: string, muvelet: string, celpont: string, reszletek: string) {
  await prisma.naplo
    .create({ data: { felhasznalo: email, muvelet, celpont, reszletek } })
    .catch(() => null);
}

/* ------------------------------------------------------------------ */
/*  E-mail megerősítés                                                 */
/* ------------------------------------------------------------------ */

/** A megerősítő token beváltása (a /verify-email oldal hívja).
 *
 * Szándékosan NEM egyszer használatos: a levelezők link-ellenőrző robotjai
 * (Outlook SafeLinks, Gmail előnézet) sokszor megnyitják a linket, mielőtt az
 * ember rákattintana. A megerősítés ismétlése ártalmatlan, ezért a token a
 * lejáratáig érvényes marad — második kattintásra „már megerősítve" a válasz. */
export async function verifyEmailToken(
  token: string
): Promise<"ok" | "invalid" | "already"> {
  const email = await peekAuthToken(token, "EMAIL_VERIFY");
  if (!email) return "invalid";

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return "invalid";
  if (user.emailVerified) return "already";

  await prisma.user.update({
    where: { email },
    data: { emailVerified: new Date() },
  });
  await logNaplo(email, "MEGERŐSÍTÉS", email, "E-mail cím megerősítve.");
  return "ok";
}

/** Megerősítő e-mail újraküldése. Adatszivárgás-mentes: mindig ugyanazt üzeni. */
export async function resendVerification(
  _prev: AccountFormState,
  formData: FormData
): Promise<AccountFormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email) return { error: "Add meg az e-mail címed." };

  const user = await prisma.user.findUnique({ where: { email } });
  if (user && !user.emailVerified) {
    try {
      const token = await createAuthToken(email, "EMAIL_VERIFY");
      await sendVerificationEmail(email, user.name, `${getBaseUrl()}/verify-email?token=${token}`);
    } catch {
      return { error: "Az e-mail elküldése most nem sikerült. Próbáld újra később." };
    }
  }
  return {
    success: "Ha a cím regisztrált és még nincs megerősítve, elküldtük a megerősítő levelet.",
  };
}

/* ------------------------------------------------------------------ */
/*  Elfelejtett jelszó                                                 */
/* ------------------------------------------------------------------ */

/** Jelszó-visszaállító e-mail kérése. Mindig generikus választ ad (enumeráció ellen). */
export async function requestPasswordReset(
  _prev: AccountFormState,
  formData: FormData
): Promise<AccountFormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email) return { error: "Add meg az e-mail címed." };

  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    try {
      const token = await createAuthToken(email, "PASSWORD_RESET");
      await sendPasswordResetEmail(email, `${getBaseUrl()}/reset-password?token=${token}`);
    } catch {
      return { error: "Az e-mail elküldése most nem sikerült. Próbáld újra később." };
    }
  }
  return {
    success: "Ha a cím regisztrált, elküldtük a jelszó-visszaállító levelet. Nézd meg a postaládád.",
  };
}

/** Új jelszó beállítása a visszaállító tokennel (a token a form-actionhöz van kötve). */
export async function resetPassword(
  token: string,
  _prev: AccountFormState,
  formData: FormData
): Promise<AccountFormState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  if (password.length < 8) return { error: "A jelszó legalább 8 karakter legyen." };
  if (password !== confirm) return { error: "A két jelszó nem egyezik." };

  const email = await consumeAuthToken(token, "PASSWORD_RESET");
  if (!email) {
    return { error: "A link érvénytelen vagy lejárt. Kérj új jelszó-visszaállítást." };
  }

  const hashed = await bcrypt.hash(password, 10);
  // A jelszó beállítása egyúttal megerősíti az e-mail címet is (a token a postaládából jött).
  await prisma.user.update({
    where: { email },
    data: { password: hashed, emailVerified: new Date() },
  });
  await logNaplo(email, "JELSZÓ-VISSZAÁLLÍTÁS", email, "Jelszó megváltoztatva e-mailes linkkel.");

  return { success: "A jelszavad megváltozott. Most már bejelentkezhetsz az új jelszóval." };
}

/* ------------------------------------------------------------------ */
/*  Bejelentkezve: jelszó módosítása + fiók törlése                    */
/* ------------------------------------------------------------------ */

export async function changePassword(
  _prev: AccountFormState,
  formData: FormData
): Promise<AccountFormState> {
  const session = await auth();
  if (!session?.user?.email) return { error: "Nincs bejelentkezve." };

  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  if (next.length < 8) return { error: "Az új jelszó legalább 8 karakter legyen." };
  if (next !== confirm) return { error: "A két új jelszó nem egyezik." };

  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user) return { error: "A fiók nem található." };

  const ok = await bcrypt.compare(current, user.password);
  if (!ok) return { error: "A jelenlegi jelszó hibás." };

  await prisma.user.update({
    where: { id: user.id },
    data: { password: await bcrypt.hash(next, 10) },
  });
  await logNaplo(user.email, "JELSZÓ-MÓDOSÍTÁS", user.email, "Jelszó megváltoztatva a fiók oldalon.");

  return { success: "A jelszavad megváltozott." };
}

export async function deleteAccount(
  _prev: AccountFormState,
  formData: FormData
): Promise<AccountFormState> {
  const session = await auth();
  if (!session?.user?.email) return { error: "Nincs bejelentkezve." };

  const password = String(formData.get("password") ?? "");
  const user = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!user) return { error: "A fiók nem található." };

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return { error: "A jelszó hibás, a fiók nem lett törölve." };

  // Az utolsó admin ne tudja kitörölni magát (ne maradjon adminisztrátor nélkül a rendszer).
  if (user.role === "ADMIN") {
    const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
    if (adminCount <= 1) {
      return {
        error: "Te vagy az utolsó adminisztrátor — előbb nevezz ki másik admint, utána törölhető a fiók.",
      };
    }
  }

  await prisma.authToken.deleteMany({ where: { email: user.email } }).catch(() => null);
  await prisma.user.delete({ where: { id: user.id } });
  await logNaplo(user.email, "FIÓK-TÖRLÉS", user.email, "A felhasználó törölte a saját fiókját.");

  // Kijelentkeztetés és átirányítás a főoldalra (a signOut redirectet dob).
  await signOut({ redirectTo: "/?deleted=1" });
  return null;
}
