"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getStorageClient, KEPEK_BUCKET, isStorageConfigured } from "@/lib/storage";

export type KepFormState = { error?: string; success?: boolean } | null;

const MAX_KEP_MERET = 5 * 1024 * 1024; // 5 MB (tömörítés után bőven elég)
const MAX_KEP_DARAB = 10; // ruhánként legfeljebb ennyi kép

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

/**
 * Egy (már böngészőben tömörített) képet tölt fel a Supabase Storage-ba,
 * és rögzíti a Kep táblában.
 */
export async function uploadKep(
  ruhaId: string,
  _prevState: KepFormState,
  formData: FormData
): Promise<KepFormState> {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return { error: "Nincs jogosultságod ehhez a művelethez." };
  }

  if (!isStorageConfigured()) {
    return {
      error:
        "A képtárolás nincs beállítva (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY hiányzik).",
    };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Nem érkezett fájl." };
  }
  if (!file.type.startsWith("image/")) {
    return { error: "Csak képfájl tölthető fel." };
  }
  if (file.size > MAX_KEP_MERET) {
    return { error: "A kép túl nagy (max. 5 MB a tömörítés után)." };
  }

  const ruha = await prisma.ruha.findUnique({
    where: { id: ruhaId },
    include: { _count: { select: { kepek: true } } },
  });
  if (!ruha) return { error: "A ruha nem található." };
  if (ruha._count.kepek >= MAX_KEP_DARAB) {
    return { error: `Egy ruhához legfeljebb ${MAX_KEP_DARAB} kép tartozhat.` };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const utvonal = `${ruhaId}/${crypto.randomUUID()}.${ext}`;

  const supabase = getStorageClient();
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from(KEPEK_BUCKET)
    .upload(utvonal, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return { error: `Feltöltési hiba: ${uploadError.message}` };
  }

  const { data: pub } = supabase.storage.from(KEPEK_BUCKET).getPublicUrl(utvonal);

  await prisma.kep.create({
    data: { ruhaId, url: pub.publicUrl, utvonal },
  });

  await logNaplo(
    session.user.email ?? "ismeretlen",
    "KÉP FELTÖLTÉS",
    ruha.azonosito,
    `Kép feltöltve a(z) ${ruha.azonosito} ruhához.`
  );

  revalidatePath("/dashboard");
  return { success: true };
}

/**
 * Töröl egy képet a Storage-ból és a Kep táblából.
 */
export async function deleteKep(kepId: string): Promise<void> {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") return;

  const kep = await prisma.kep.findUnique({
    where: { id: kepId },
    include: { ruha: { select: { azonosito: true } } },
  });
  if (!kep) return;

  if (isStorageConfigured()) {
    const supabase = getStorageClient();
    await supabase.storage.from(KEPEK_BUCKET).remove([kep.utvonal]);
  }

  await prisma.kep.delete({ where: { id: kepId } });

  await logNaplo(
    session.user.email ?? "ismeretlen",
    "KÉP TÖRLÉS",
    kep.ruha.azonosito,
    `Kép törölve a(z) ${kep.ruha.azonosito} ruhától.`
  );

  revalidatePath("/dashboard");
}
