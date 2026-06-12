"use server";

import { signIn, auth } from "@/auth";
import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import type { Statusz } from "@prisma/client";
import { getStorageClient, KEPEK_BUCKET, isStorageConfigured } from "@/lib/storage";
// A login-form ezt a sentinelt ismeri fel a „megerősítő e-mail újraküldése"
// gomb megjelenítéséhez. Külön (nem "use server") modulból, mert egy server
// action fájl csak async függvényeket exportálhat.
import { EMAIL_NEM_MEGEROSITETT } from "@/lib/auth-constants";

export async function authenticate(
  _prevState: string | null,
  formData: FormData
): Promise<string | null> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return "Add meg az e-mail címet és a jelszót.";
  }

  // Ha a fiók létezik és a jelszó helyes, de még nincs megerősítve az e-mail,
  // egyértelmű visszajelzést adunk (a generikus „hibás jelszó" helyett).
  const user = await prisma.user.findUnique({ where: { email } });
  if (user && !user.emailVerified) {
    const ok = await bcrypt.compare(password, user.password);
    if (ok) return EMAIL_NEM_MEGEROSITETT;
  }

  try {
    await signIn("credentials", { email, password, redirectTo: "/dashboard" });
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return "Hibás e-mail cím vagy jelszó.";
        default:
          return "Hiba történt a bejelentkezés során.";
      }
    }
    throw error;
  }
  return null;
}

export type RuhaFormState = { error?: string; success?: boolean; newId?: string } | null;

const VALID_STATUSZ = ["RAKTARON", "KIADVA", "SELEJTEZVE"];

function parseStatusz(value: FormDataEntryValue | null): Statusz {
  const raw = String(value ?? "RAKTARON");
  return (VALID_STATUSZ.includes(raw) ? raw : "RAKTARON") as Statusz;
}

type RuhaInput = {
  nev: string | null;
  azonosito: string;
  allapot: string | null;
  tajegysegId: string;
  tipusId: string;
  megjegyzes: string | null;
};

function parseRuhaForm(formData: FormData): { data?: RuhaInput; error?: string } {
  const azonosito = String(formData.get("azonosito") ?? "").trim();
  const tajegysegId = String(formData.get("tajegysegId") ?? "").trim();
  const tipusId = String(formData.get("tipusId") ?? "").trim();

  if (!azonosito) return { error: "Az azonosító megadása kötelező." };
  if (!tajegysegId) return { error: "Válassz tájegységet." };
  if (!tipusId) return { error: "Válassz típust." };

  return {
    data: {
      azonosito,
      tajegysegId,
      tipusId,
      nev: String(formData.get("nev") ?? "").trim() || null,
      allapot: String(formData.get("allapot") ?? "").trim() || null,
      megjegyzes: String(formData.get("megjegyzes") ?? "").trim() || null,
    },
  };
}

async function logNaplo(
  email: string,
  muvelet: string,
  celpont: string,
  reszletek: string
) {
  await prisma.naplo
    .create({ data: { felhasznalo: email, muvelet, celpont, reszletek } })
    .catch(() => null);
}

export async function addRuha(
  _prevState: RuhaFormState,
  formData: FormData
): Promise<RuhaFormState> {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return { error: "Nincs jogosultságod ehhez a művelethez." };
  }

  const { data, error } = parseRuhaForm(formData);
  if (error || !data) return { error };

  const existing = await prisma.ruha.findUnique({
    where: { azonosito: data.azonosito },
  });
  if (existing) return { error: `Az '${data.azonosito}' azonosító már foglalt.` };

  const created = await prisma.ruha.create({ data });

  // Mentéskor csatolt képek feltöltése
  await uploadKepekFromFormData(formData, created.id);

  await logNaplo(
    session.user.email ?? "ismeretlen",
    "LÉTREHOZÁS",
    data.azonosito,
    `Új ruha felvéve: ${data.nev ?? "(névtelen)"}`
  );

  revalidatePath("/dashboard");
  return { success: true, newId: created.id };
}

export async function updateRuha(
  id: string,
  _prevState: RuhaFormState,
  formData: FormData
): Promise<RuhaFormState> {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return { error: "Nincs jogosultságod ehhez a művelethez." };
  }

  const { data, error } = parseRuhaForm(formData);
  if (error || !data) return { error };

  const statusz = parseStatusz(formData.get("statusz"));

  const dup = await prisma.ruha.findUnique({
    where: { azonosito: data.azonosito },
  });
  if (dup && dup.id !== id) {
    return { error: `Az '${data.azonosito}' azonosító már foglalt.` };
  }

  await prisma.ruha.update({ where: { id }, data: { ...data, statusz } });

  await logNaplo(
    session.user.email ?? "ismeretlen",
    "MÓDOSÍTÁS",
    data.azonosito,
    `Ruha módosítva: ${data.nev ?? "(névtelen)"}`
  );

  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteRuha(id: string): Promise<void> {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return;

  const ruha = await prisma.ruha.findUnique({ where: { id } });
  if (!ruha) return;

  await prisma.$transaction([
    prisma.kolcsonzes.deleteMany({ where: { ruhaId: id } }),
    prisma.ruha.delete({ where: { id } }),
  ]);

  await logNaplo(
    session.user.email ?? "ismeretlen",
    "TÖRLÉS",
    ruha.azonosito,
    `Ruha törölve: ${ruha.nev ?? "(névtelen)"}`
  );

  revalidatePath("/dashboard");
}

async function uploadKepekFromFormData(formData: FormData, ruhaId: string) {
  if (!isStorageConfigured()) return;
  const fajlok = formData.getAll("kepek");
  if (fajlok.length === 0) return;

  const supabase = getStorageClient();
  for (const fajl of fajlok) {
    if (!(fajl instanceof File) || fajl.size === 0) continue;
    const ext = fajl.name.split(".").pop()?.toLowerCase() || "jpg";
    const utvonal = `${ruhaId}/${crypto.randomUUID()}.${ext}`;
    const buffer = Buffer.from(await fajl.arrayBuffer());
    const { error } = await supabase.storage
      .from(KEPEK_BUCKET)
      .upload(utvonal, buffer, { contentType: fajl.type, upsert: false });
    if (error) continue;
    const { data: pub } = supabase.storage.from(KEPEK_BUCKET).getPublicUrl(utvonal);
    await prisma.kep.create({ data: { ruhaId, url: pub.publicUrl, utvonal } }).catch(() => null);
  }
}
