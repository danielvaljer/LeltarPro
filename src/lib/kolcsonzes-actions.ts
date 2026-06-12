"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export type KolcsonzesFormState = { error?: string; success?: boolean } | null;

export async function kiadasRuha(
  ruhaId: string,
  _prevState: KolcsonzesFormState,
  formData: FormData
): Promise<KolcsonzesFormState> {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return { error: "Nincs jogosultságod ehhez a művelethez." };
  }

  const szemelyId = String(formData.get("szemelyId") ?? "").trim();
  if (!szemelyId) return { error: "Kötelező megadni, kinek adjuk ki a ruhát." };

  const megjegyzes = String(formData.get("megjegyzes") ?? "").trim() || null;

  const [ruha, szemely] = await Promise.all([
    prisma.ruha.findUnique({ where: { id: ruhaId } }),
    prisma.szemely.findUnique({ where: { id: szemelyId } }),
  ]);

  if (!ruha) return { error: "A ruha nem található." };
  if (ruha.statusz !== "RAKTARON") return { error: "A ruha nincs raktáron." };
  if (!szemely) return { error: "A személy nem található." };

  await prisma.$transaction([
    prisma.kolcsonzes.create({ data: { ruhaId, szemelyId, megjegyzes } }),
    prisma.ruha.update({ where: { id: ruhaId }, data: { statusz: "KIADVA" } }),
  ]);

  await prisma.naplo
    .create({
      data: {
        felhasznalo: session.user.email ?? "ismeretlen",
        muvelet: "KIADÁS",
        celpont: ruha.azonosito,
        reszletek: `Kiadva: ${szemely.nev}`,
      },
    })
    .catch(() => null);

  revalidatePath("/dashboard");
  return { success: true };
}

export async function visszavetelRuha(kolcsonzesId: string): Promise<void> {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return;

  const k = await prisma.kolcsonzes.findUnique({
    where: { id: kolcsonzesId },
    include: {
      ruha: { select: { azonosito: true } },
      szemely: { select: { nev: true } },
    },
  });
  if (!k) return;

  await prisma.$transaction([
    prisma.kolcsonzes.update({ where: { id: kolcsonzesId }, data: { visszavetel: new Date() } }),
    prisma.ruha.update({ where: { id: k.ruhaId }, data: { statusz: "RAKTARON" } }),
  ]);

  await prisma.naplo
    .create({
      data: {
        felhasznalo: session.user.email ?? "ismeretlen",
        muvelet: "VISSZAVÉTEL",
        celpont: k.ruha.azonosito,
        reszletek: `Visszavéve: ${k.szemely.nev}`,
      },
    })
    .catch(() => null);

  revalidatePath("/dashboard");
}
