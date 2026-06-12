import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import {
  buildLeltarWorkbook,
  formatDate,
  STATUSZ_LABEL,
} from "@/lib/leltar-excel";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await auth();
  if (!session) {
    return new Response("Bejelentkezés szükséges.", { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") || "";
  const tajegysegFilter = searchParams.get("tajegyseg") || "";
  const tipusFilter = searchParams.get("tipus") || "";
  const statuszFilter = searchParams.get("statusz") || "";
  const szemelyFilter = searchParams.get("szemely") || "";

  // Ugyanaz a szűrőlogika, mint a dashboardon — de lapozás nélkül, minden találat.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const andClauses: any[] = [];
  if (query) {
    andClauses.push({
      OR: [
        { nev: { contains: query, mode: "insensitive" } },
        { azonosito: { contains: query, mode: "insensitive" } },
        { megjegyzes: { contains: query, mode: "insensitive" } },
      ],
    });
  }
  if (tajegysegFilter) andClauses.push({ tajegysegId: tajegysegFilter });
  if (tipusFilter) andClauses.push({ tipusId: tipusFilter });
  if (statuszFilter) andClauses.push({ statusz: statuszFilter });
  if (szemelyFilter) {
    andClauses.push({
      kolcsonzesek: { some: { szemelyId: szemelyFilter, visszavetel: null } },
    });
  }
  const where = andClauses.length > 0 ? { AND: andClauses } : {};

  const ruhak = await prisma.ruha.findMany({
    where,
    include: {
      tajegyseg: { select: { nev: true } },
      tipus: { select: { nev: true } },
      _count: { select: { kepek: true } },
      kolcsonzesek: {
        where: { visszavetel: null },
        orderBy: { kiadasIdeje: "desc" },
        take: 1,
        select: { szemely: { select: { nev: true } } },
      },
    },
    orderBy: { azonosito: "asc" },
  });

  const workbook = buildLeltarWorkbook(
    ruhak.map((r) => ({
      azonosito: r.azonosito,
      nev: r.nev ?? "",
      tajegyseg: r.tajegyseg.nev,
      tipus: r.tipus.nev,
      allapot: r.allapot ?? "",
      statusz: STATUSZ_LABEL[r.statusz] ?? r.statusz,
      kiadvaNeki: r.kolcsonzesek[0]?.szemely.nev ?? "",
      megjegyzes: r.megjegyzes ?? "",
      kepekSzama: r._count.kepek,
      rogzitve: r.createdAt,
    }))
  );

  const buffer = await workbook.xlsx.writeBuffer();

  await prisma.naplo
    .create({
      data: {
        felhasznalo: session.user?.email ?? session.user?.name ?? "ismeretlen",
        muvelet: "EXPORT",
        celpont: "Leltár (Excel)",
        reszletek: `${ruhak.length} tétel exportálva`,
      },
    })
    .catch(() => null);

  const filename = `leltar-${formatDate(new Date()).replace(/\./g, "-")}.xlsx`;

  return new Response(buffer as ArrayBuffer, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
