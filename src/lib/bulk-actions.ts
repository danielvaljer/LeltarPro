"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function bulkDeleteRuhak(ids: string[]): Promise<{ error?: string }> {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return { error: "Nincs jogosultságod ehhez a művelethez." };
  }
  if (ids.length === 0) return {};

  await prisma.$transaction([
    prisma.kolcsonzes.deleteMany({ where: { ruhaId: { in: ids } } }),
    prisma.ruha.deleteMany({ where: { id: { in: ids } } }),
  ]);

  await prisma.naplo
    .create({
      data: {
        felhasznalo: session.user.email ?? "ismeretlen",
        muvelet: "TÖRLÉS",
        celpont: `${ids.length} ruha`,
        reszletek: `Tömeges törlés: ${ids.length} db`,
      },
    })
    .catch(() => null);

  revalidatePath("/dashboard");
  return {};
}

export async function bulkKiadasRuhak(
  ruhaIds: string[],
  szemelyId: string
): Promise<{ error?: string }> {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return { error: "Nincs jogosultságod ehhez a művelethez." };
  }
  if (ruhaIds.length === 0) return {};

  const szemely = await prisma.szemely.findUnique({ where: { id: szemelyId } });
  if (!szemely) return { error: "A személy nem található." };

  const ruhak = await prisma.ruha.findMany({
    where: { id: { in: ruhaIds }, statusz: "RAKTARON" },
    select: { id: true },
  });
  if (ruhak.length === 0) return { error: "Egy sem raktáron a kijelölt ruhák közül." };

  const raktaronIds = ruhak.map((r) => r.id);

  await prisma.$transaction(async (tx) => {
    await tx.kolcsonzes.createMany({
      data: raktaronIds.map((ruhaId) => ({ ruhaId, szemelyId })),
    });
    await tx.ruha.updateMany({
      where: { id: { in: raktaronIds } },
      data: { statusz: "KIADVA" },
    });
  });

  await prisma.naplo
    .create({
      data: {
        felhasznalo: session.user.email ?? "ismeretlen",
        muvelet: "KIADÁS",
        celpont: `${raktaronIds.length} ruha`,
        reszletek: `Tömeges kiadás: ${raktaronIds.length} db, kinek: ${szemely.nev}`,
      },
    })
    .catch(() => null);

  revalidatePath("/dashboard");
  return {};
}
