import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import NewRuhaButton from "@/components/new-ruha-button";
import FilterBar from "@/components/filter-bar";
import RuhaLista, { type RuhaListaItem } from "@/components/ruha-lista";
import type { RuhaForEdit } from "@/components/ruha-dialog";
import type { AktívKolcsonzes } from "@/components/ruha-row-actions";
import type { KepItem } from "@/components/kep-kezelo";
import { FileUp, DatabaseBackup } from "lucide-react";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tajegyseg?: string; tipus?: string; statusz?: string; szemely?: string; page?: string }>;
}) {
  const params = await searchParams;
  const query = params.q || "";
  const tajegysegFilter = params.tajegyseg || "";
  const tipusFilter = params.tipus || "";
  const statuszFilter = params.statusz || "";
  const szemelyFilter = params.szemely || "";
  const page = Math.max(1, parseInt(params.page ?? "1", 10));

  const session = await auth();
  const isAdmin = session?.user.role === "ADMIN";

  // Szűrő feltételek összeállítása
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

  const [ruhakRaw, total, tajegysegek, tipusok, szemelyek] = await Promise.all([
    prisma.ruha.findMany({
      where,
      include: {
        tajegyseg: true,
        tipus: true,
        kepek: { orderBy: { createdAt: "asc" }, select: { id: true, url: true } },
        kolcsonzesek: {
          where: { visszavetel: null },
          orderBy: { kiadasIdeje: "desc" },
          take: 1,
          select: {
            id: true,
            szemely: { select: { id: true, nev: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.ruha.count({ where }),
    prisma.tajegyseg.findMany({ orderBy: { nev: "asc" } }),
    prisma.tipus.findMany({ orderBy: { nev: "asc" } }),
    prisma.szemely.findMany({ orderBy: { nev: "asc" } }),
  ]);

  const ruhak: RuhaListaItem[] = ruhakRaw.map((r) => ({
    id: r.id,
    nev: r.nev,
    azonosito: r.azonosito,
    allapot: r.allapot,
    statusz: r.statusz,
    kepUrls: r.kepek.map((k) => k.url),
    tajegyseg: r.tajegyseg,
    tipus: r.tipus,
    forEdit: {
      id: r.id,
      nev: r.nev,
      azonosito: r.azonosito,
      allapot: r.allapot,
      statusz: r.statusz,
      megjegyzes: r.megjegyzes,
      tajegysegId: r.tajegysegId,
      tipusId: r.tipusId,
      kepek: r.kepek satisfies KepItem[],
    } satisfies RuhaForEdit,
    aktívKolcsonzes: r.kolcsonzesek[0]
      ? ({ id: r.kolcsonzesek[0].id, szemely: r.kolcsonzesek[0].szemely } satisfies AktívKolcsonzes)
      : null,
  }));

  const hasFilters = query || tajegysegFilter || tipusFilter || statuszFilter || szemelyFilter;

  // Az aktuális szűrőket átadjuk az exportnak, hogy a látott nézet kerüljön a fájlba.
  const exportParams = new URLSearchParams();
  if (query) exportParams.set("q", query);
  if (tajegysegFilter) exportParams.set("tajegyseg", tajegysegFilter);
  if (tipusFilter) exportParams.set("tipus", tipusFilter);
  if (statuszFilter) exportParams.set("statusz", statuszFilter);
  if (szemelyFilter) exportParams.set("szemely", szemelyFilter);
  const exportQs = exportParams.toString();
  const exportHref = `/api/export${exportQs ? `?${exportQs}` : ""}`;

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-300">
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Készlet / Leltár</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Kövesd nyomon a ruhákat, állapotukat és kölcsönzéseiket.
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href={exportHref}
            className={cn(buttonVariants({ variant: "outline" }), "flex-1 sm:flex-none")}
            title="A jelenlegi (szűrt) nézet letöltése Excel fájlként"
          >
            <FileUp className="mr-2 h-4 w-4" /> Excel
          </a>
          {isAdmin && (
            <a
              href="/api/backup"
              className={cn(buttonVariants({ variant: "outline" }), "flex-1 sm:flex-none")}
              title="Teljes biztonsági mentés letöltése: minden adat (Excel, CSV, JSON) és minden fotó egyetlen ZIP fájlban"
            >
              <DatabaseBackup className="mr-2 h-4 w-4" /> Mentés
            </a>
          )}
          {isAdmin && (
            <div className="flex-1 sm:flex-none">
              <NewRuhaButton tajegysegek={tajegysegek} tipusok={tipusok} />
            </div>
          )}
        </div>
      </div>

      <Card>
        <CardHeader className="space-y-4 pb-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Összes Ruha</CardTitle>
              <CardDescription>
                {total} találat{hasFilters ? " (szűrve)" : ""}
              </CardDescription>
            </div>
          </div>
          <FilterBar tajegysegek={tajegysegek} tipusok={tipusok} szemelyek={szemelyek} />
        </CardHeader>
        <CardContent>
          {total === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-center border rounded-md border-dashed bg-muted/30">
              <h3 className="mt-2 text-sm font-semibold">Nincs találat</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {hasFilters
                  ? "Nem található ruha a megadott szűrési feltételekre."
                  : isAdmin
                  ? 'A készlet üres. Add hozzá az első ruhát az "Új tétel" gombbal.'
                  : "A készlet jelenleg üres."}
              </p>
            </div>
          ) : (
            <RuhaLista
              ruhak={ruhak}
              tajegysegek={tajegysegek}
              tipusok={tipusok}
              szemelyek={szemelyek}
              isAdmin={isAdmin}
              total={total}
              page={page}
              pageSize={PAGE_SIZE}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
