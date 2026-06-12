"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function requireAdmin() {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    redirect("/dashboard");
  }
  return session;
}

// --- Tájegység ---

export async function addTajegyseg(
  _prevState: string | null,
  formData: FormData
): Promise<string | null> {
  const session = await requireAdmin();
  const nev = (formData.get("nev") as string ?? "").trim();
  const leiras = (formData.get("leiras") as string ?? "").trim() || null;

  if (!nev) return "A megnevezés kötelező.";

  const existing = await prisma.tajegyseg.findUnique({ where: { nev } });
  if (existing) return `A(z) "${nev}" tájegység már létezik.`;

  await prisma.tajegyseg.create({ data: { nev, leiras } });

  await prisma.naplo
    .create({
      data: {
        felhasznalo: session.user?.email ?? "admin",
        muvelet: "LÉTREHOZÁS",
        celpont: `Tájegység: ${nev}`,
        reszletek: "Új tájegység hozzáadva.",
      },
    })
    .catch(() => null);

  revalidatePath("/dashboard/kategoriak");
  return null;
}

export async function deleteTajegyseg(id: string): Promise<void> {
  const session = await requireAdmin();

  const inUse = await prisma.ruha.count({ where: { tajegysegId: id } });
  if (inUse > 0) return;

  const tajegyseg = await prisma.tajegyseg.findUnique({ where: { id } });
  await prisma.tajegyseg.delete({ where: { id } });

  await prisma.naplo
    .create({
      data: {
        felhasznalo: session.user?.email ?? "admin",
        muvelet: "TÖRLÉS",
        celpont: `Tájegység: ${tajegyseg?.nev ?? id}`,
        reszletek: "Tájegység törölve.",
      },
    })
    .catch(() => null);

  revalidatePath("/dashboard/kategoriak");
}

// --- Típus ---

export async function addTipus(
  _prevState: string | null,
  formData: FormData
): Promise<string | null> {
  const session = await requireAdmin();
  const nev = (formData.get("nev") as string ?? "").trim();
  const leiras = (formData.get("leiras") as string ?? "").trim() || null;

  if (!nev) return "A megnevezés kötelező.";

  const existing = await prisma.tipus.findUnique({ where: { nev } });
  if (existing) return `A(z) "${nev}" típus már létezik.`;

  await prisma.tipus.create({ data: { nev, leiras } });

  await prisma.naplo
    .create({
      data: {
        felhasznalo: session.user?.email ?? "admin",
        muvelet: "LÉTREHOZÁS",
        celpont: `Típus: ${nev}`,
        reszletek: "Új típus hozzáadva.",
      },
    })
    .catch(() => null);

  revalidatePath("/dashboard/kategoriak");
  return null;
}

export async function deleteTipus(id: string): Promise<void> {
  const session = await requireAdmin();

  const inUse = await prisma.ruha.count({ where: { tipusId: id } });
  if (inUse > 0) return;

  const tipus = await prisma.tipus.findUnique({ where: { id } });
  await prisma.tipus.delete({ where: { id } });

  await prisma.naplo
    .create({
      data: {
        felhasznalo: session.user?.email ?? "admin",
        muvelet: "TÖRLÉS",
        celpont: `Típus: ${tipus?.nev ?? id}`,
        reszletek: "Típus törölve.",
      },
    })
    .catch(() => null);

  revalidatePath("/dashboard/kategoriak");
}

// --- Személy ---

export async function addSzemely(
  _prevState: string | null,
  formData: FormData
): Promise<string | null> {
  const session = await requireAdmin();
  const nev = (formData.get("nev") as string ?? "").trim();
  if (!nev) return "A név megadása kötelező.";

  const existing = await prisma.szemely.findFirst({ where: { nev } });
  if (existing) return `A(z) "${nev}" személy már szerepel a listán.`;

  await prisma.szemely.create({ data: { nev } });

  await prisma.naplo
    .create({
      data: {
        felhasznalo: session.user?.email ?? "admin",
        muvelet: "LÉTREHOZÁS",
        celpont: `Személy: ${nev}`,
        reszletek: "Új személy hozzáadva.",
      },
    })
    .catch(() => null);

  revalidatePath("/dashboard/kategoriak");
  return null;
}

export async function deleteSzemely(id: string): Promise<void> {
  const session = await requireAdmin();

  const inUse = await prisma.kolcsonzes.count({ where: { szemelyId: id } });
  if (inUse > 0) return;

  const szemely = await prisma.szemely.findUnique({ where: { id } });
  await prisma.szemely.delete({ where: { id } });

  await prisma.naplo
    .create({
      data: {
        felhasznalo: session.user?.email ?? "admin",
        muvelet: "TÖRLÉS",
        celpont: `Személy: ${szemely?.nev ?? id}`,
        reszletek: "Személy törölve.",
      },
    })
    .catch(() => null);

  revalidatePath("/dashboard/kategoriak");
}
