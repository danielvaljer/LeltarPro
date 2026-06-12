import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import AddKategoriaForm from "@/components/add-kategoria-form";
import DeleteKategoriaButton from "@/components/delete-kategoria-button";
import {
  addTajegyseg,
  deleteTajegyseg,
  addTipus,
  deleteTipus,
  addSzemely,
  deleteSzemely,
} from "@/lib/admin-actions";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function KategoriakPage() {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") redirect("/dashboard");

  const [tajegysegek, tipusok, szemelyek] = await Promise.all([
    prisma.tajegyseg.findMany({
      orderBy: { nev: "asc" },
      include: { _count: { select: { ruhak: true } } },
    }),
    prisma.tipus.findMany({
      orderBy: { nev: "asc" },
      include: { _count: { select: { ruhak: true } } },
    }),
    prisma.szemely.findMany({
      orderBy: { nev: "asc" },
      include: { _count: { select: { kolcsonzesek: true } } },
    }),
  ]);

  return (
    <div className="space-y-6">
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
        <h1 className="text-3xl font-bold tracking-tight">Kategóriák kezelése</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Tájegységek, típusok és személyek, amelyeket a leltárban lehet használni.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Tájegységek */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Tájegységek</CardTitle>
            <CardDescription>Pl. Kalocsai, Matyó, Széki, Rábaközi</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <AddKategoriaForm action={addTajegyseg} placeholder="pl. Kalocsai" />
            <div className="space-y-1">
              {tajegysegek.length === 0 ? (
                <p className="text-sm text-muted-foreground py-2 text-center">
                  Még nincs felvett tájegység.
                </p>
              ) : (
                tajegysegek.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between rounded-md px-3 py-2 hover:bg-muted/50 group"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{t.nev}</span>
                      {t._count.ruhak > 0 && (
                        <Badge variant="secondary" className="text-xs">
                          {t._count.ruhak} ruha
                        </Badge>
                      )}
                    </div>
                    <DeleteKategoriaButton
                      id={t.id}
                      inUse={t._count.ruhak > 0}
                      action={deleteTajegyseg}
                    />
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Típusok */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Ruhadarab típusok</CardTitle>
            <CardDescription>Pl. Párta, Pruszlik, Bőgatya, Melles</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <AddKategoriaForm action={addTipus} placeholder="pl. Pruszlik" />
            <div className="space-y-1">
              {tipusok.length === 0 ? (
                <p className="text-sm text-muted-foreground py-2 text-center">
                  Még nincs felvett típus.
                </p>
              ) : (
                tipusok.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between rounded-md px-3 py-2 hover:bg-muted/50 group"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{t.nev}</span>
                      {t._count.ruhak > 0 && (
                        <Badge variant="secondary" className="text-xs">
                          {t._count.ruhak} ruha
                        </Badge>
                      )}
                    </div>
                    <DeleteKategoriaButton
                      id={t.id}
                      inUse={t._count.ruhak > 0}
                      action={deleteTipus}
                    />
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Személyek */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Személyek</CardTitle>
            <CardDescription>Az egyesület tagjai, akiknek ruhát lehet kiadni</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <AddKategoriaForm action={addSzemely} placeholder="pl. Kovács Anna" />
            <div className="space-y-1">
              {szemelyek.length === 0 ? (
                <p className="text-sm text-muted-foreground py-2 text-center">
                  Még nincs felvett személy.
                </p>
              ) : (
                szemelyek.map((sz) => (
                  <div
                    key={sz.id}
                    className="flex items-center justify-between rounded-md px-3 py-2 hover:bg-muted/50 group"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{sz.nev}</span>
                      {sz._count.kolcsonzesek > 0 && (
                        <Badge variant="secondary" className="text-xs">
                          {sz._count.kolcsonzesek} kölcsönzés
                        </Badge>
                      )}
                    </div>
                    <DeleteKategoriaButton
                      id={sz.id}
                      inUse={sz._count.kolcsonzesek > 0}
                      action={deleteSzemely}
                    />
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
