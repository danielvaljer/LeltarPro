"use server";

import { signOut } from "@/auth";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createAuthToken } from "@/lib/tokens";
import { sendVerificationEmail, getBaseUrl } from "@/lib/email";

export async function logout() {
  await signOut({ redirectTo: "/" });
}

/** Megerősítő e-mail (újra)küldése egy fiókhoz. */
async function kuldVerifikaciot(email: string, name: string | null) {
  const token = await createAuthToken(email, "EMAIL_VERIFY");
  const url = `${getBaseUrl()}/verify-email?token=${token}`;
  await sendVerificationEmail(email, name, url);
}

export async function registerUser(
  _prevState: string | null,
  formData: FormData
): Promise<string | null> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!name || !email || !password || !confirmPassword) {
    return "Minden mező kitöltése kötelező.";
  }
  if (password.length < 8) {
    return "A jelszó legalább 8 karakter legyen.";
  }
  if (password !== confirmPassword) {
    return "A két jelszó nem egyezik.";
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return "Ez az e-mail cím már regisztrálva van.";
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  // emailVerified marad null → a fiók megerősítésre vár, addig nem lehet belépni.
  await prisma.user.create({
    data: { name, email, password: hashedPassword, role: "GUEST" },
  });

  await prisma.naplo
    .create({
      data: {
        felhasznalo: email,
        muvelet: "REGISZTRACIO",
        celpont: email,
        reszletek: "Új vendég felhasználó regisztrált (e-mail megerősítésre vár).",
      },
    })
    .catch(() => null);

  // Megerősítő e-mail kiküldése. Ha a küldés elhasal, a regisztráció akkor is
  // létrejött — a felhasználó a bejelentkező oldalon újraküldheti a levelet.
  try {
    await kuldVerifikaciot(email, name);
  } catch {
    // szándékosan elnyeljük: az „újraküldés" gomb fedezi
  }

  redirect("/?verify=sent");
}