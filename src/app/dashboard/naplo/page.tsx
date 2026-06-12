import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import NaploSearch from "@/components/naplo-search";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

// Badge-szín az ismert műveletekhez; ismeretlennél semleges.
const MUVELET_VARIANT: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  LÉTREHOZÁS: "default",
  MÓDOSÍTÁS: "secondary",
  TÖRLÉS: "destructive",
  KIKÖLCSÖNZÉS: "outline",
  VISSZAVÉTEL: "outline",
  EXPORT: "outline",
  MENTÉS: "outline",
  REGISZTRÁCIÓ: "secondary",
};

function muveletVariant(m: string) {
  return MUVELET_VARIANT[m] ?? "secondary";
}

function formatDateTime(d: Date): string {
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const h = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${y}.${mo}.${day} ${h}:${min}`;
}

export default async function NaploPage({
  searchParams,
}: {
  searchParams: Promise<{ muvelet?: string; q?: string; page?: string }>;
}) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") redirect("/dashboard");

  const params = await searchParams;
  const muveletFilter = params.muvelet || "";
  const query = (params.q || "").trim();
  const page = Math.max(1, parseInt(params.page ?? "1", 10));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const andClauses: any[] = [];
  if (muveletFilter) andClauses.push({ muvelet: muveletFilter });
  if (query) {
    andClauses.push({
      OR: [
        { celpont: { contains: query, mode: "insensitive" } },
        { reszletek: { contains: query, mode: "insensitive" } },
        { felhasznalo: { contains: query, mode: "insensitive" } },
      ],
    });
  }
  const where = andClauses.length > 0 ? { AND: andClauses } : {};

  const [bejegyzesek, total, muveletek] = await Promise.all([
    prisma.naplo.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.naplo.count({ where }),
    prisma.naplo.findMany({
      distinct: ["muvelet"],
      select: { muvelet: true },
      orderBy: { muvelet: "asc" },
    }),
  ]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  function pageHref(p: number) {
    const sp = new URLSearchParams();
    if (muveletFilter) sp.set("muvelet", muveletFilter);
    if (query) sp.set("q", query);
    sp.set("page", String(p));
    return `?${sp.toString()}`;
  }

  // A művelet-chip vált, de a szabad szöveges keresés megmarad
  function szuroHref(m: string) {
    const sp = new URLSearchParams();
    if (m) sp.set("muvelet", m);
    if (query) sp.set("q", query);
    const qs = sp.toString();
    return qs ? `?${qs}` : "/dashboard/naplo";
  }

  const chip = (aktiv: boolean) =>
    cn(
      "inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium transition-colors",
      aktiv
        ? "bg-primary text-primary-foreground border-primary"
        : "bg-transparent hover:bg-muted text-muted-foreground"
    );

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-300">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard"
          className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Vissza a leltárhoz
        </Link>
      </div>

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Napló</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Minden módosítás visszakövethető: ki, mikor, mit hozott létre, módosított vagy törölt.
        </p>
      </div>

      <Card>
        <CardHeader className="space-y-4 pb-4">
          <div>
            <CardTitle>Eseménynapló</CardTitle>
            <CardDescription>
              {total} bejegyzés
              {muveletFilter ? ` · ${muveletFilter}` : ""}
              {query ? ` · „${query}” keresés` : ""}
            </CardDescription>
          </div>
          {/* Szabad szöveges keresés (célpont, részletek, felhasználó) */}
          <NaploSearch />
          {/* Szűrő a művelet típusára */}
          <div className="flex flex-wrap gap-1.5">
            <Link href={szuroHref("")} className={chip(!muveletFilter)}>
              Mind
            </Link>
            {muveletek.map((m) => (
              <Link
                key={m.muvelet}
                href={szuroHref(m.muvelet)}
                className={chip(muveletFilter === m.muvelet)}
              >
                {m.muvelet}
              </Link>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {total === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-center border rounded-md border-dashed bg-muted/30">
              <h3 className="mt-2 text-sm font-semibold">Nincs bejegyzés</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {muveletFilter || query
                  ? "Nincs a szűrésnek megfelelő naplóbejegyzés."
                  : "Még nem történt naplózott művelet."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Mobil nézet: kártyák */}
              <div className="grid gap-3 md:hidden">
                {bejegyzesek.map((b) => (
                  <div key={b.id} className="rounded-lg border bg-card p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={muveletVariant(b.muvelet)}>{b.muvelet}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(b.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm font-medium">{b.celpont}</p>
                    {b.reszletek && (
                      <p className="text-sm text-muted-foreground">{b.reszletek}</p>
                    )}
                    <p className="text-xs text-muted-foreground">{b.felhasznalo}</p>
                  </div>
                ))}
              </div>

              {/* Asztali nézet: táblázat */}
              <div className="hidden md:block rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[150px]">Időpont</TableHead>
                      <TableHead className="w-[130px]">Művelet</TableHead>
                      <TableHead className="w-[180px]">Felhasználó</TableHead>
                      <TableHead className="w-[160px]">Célpont</TableHead>
                      <TableHead>Részletek</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bejegyzesek.map((b) => (
                      <TableRow key={b.id}>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatDateTime(b.createdAt)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={muveletVariant(b.muvelet)}>{b.muvelet}</Badge>
                        </TableCell>
                        <TableCell className="text-sm">{b.felhasznalo}</TableCell>
                        <TableCell className="text-sm font-medium">{b.celpont}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {b.reszletek || "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Lapozó */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <p className="text-sm text-muted-foreground">
                    {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} / {total}
                  </p>
                  <div className="flex gap-2">
                    {page > 1 ? (
                      <Link
                        href={pageHref(page - 1)}
                        className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                      >
                        <ChevronLeft className="h-4 w-4 mr-1" /> Előző
                      </Link>
                    ) : (
                      <span
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "pointer-events-none opacity-50"
                        )}
                      >
                        <ChevronLeft className="h-4 w-4 mr-1" /> Előző
                      </span>
                    )}
                    {page < totalPages ? (
                      <Link
                        href={pageHref(page + 1)}
                        className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                      >
                        Következő <ChevronRight className="h-4 w-4 ml-1" />
                      </Link>
                    ) : (
                      <span
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "pointer-events-none opacity-50"
                        )}
                      >
                        Következő <ChevronRight className="h-4 w-4 ml-1" />
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
