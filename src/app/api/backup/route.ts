import { Readable } from "node:stream";
import { ZipArchive } from "archiver";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { getStorageClient, KEPEK_BUCKET, isStorageConfigured } from "@/lib/storage";
import {
  buildLeltarWorkbook,
  buildCsv,
  formatDate,
  formatDateTime,
  STATUSZ_LABEL,
} from "@/lib/leltar-excel";

export const dynamic = "force-dynamic";
// A képek letöltése sok tételnél időigényes lehet (Vercelen is engedett felső határ).
export const maxDuration = 300;

/** Fájlrendszer-barát mappanév a ruha azonosítójából. */
function biztonsagosNev(s: string): string {
  return s.replace(/[\\/:*?"<>|]/g, "_").trim() || "ismeretlen";
}

export async function GET() {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return new Response("Csak admin tölthet le teljes mentést.", { status: 403 });
  }

  const [tajegysegek, tipusok, szemelyek, ruhak, kepek, kolcsonzesek, naplo] =
    await Promise.all([
      prisma.tajegyseg.findMany({ orderBy: { nev: "asc" } }),
      prisma.tipus.findMany({ orderBy: { nev: "asc" } }),
      prisma.szemely.findMany({ orderBy: { nev: "asc" } }),
      prisma.ruha.findMany({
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
      }),
      prisma.kep.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.kolcsonzes.findMany({
        include: {
          ruha: { select: { azonosito: true } },
          szemely: { select: { nev: true } },
        },
        orderBy: { kiadasIdeje: "desc" },
      }),
      prisma.naplo.findMany({ orderBy: { createdAt: "desc" } }),
    ]);

  // Kép → ZIP-beli útvonal hozzárendelés (a kepek.csv és a letöltés is ezt használja)
  const ruhaAzonosito = new Map(ruhak.map((r) => [r.id, r.azonosito]));
  const szamlalo = new Map<string, number>();
  const kepTervek = kepek.map((k) => {
    const azonosito = ruhaAzonosito.get(k.ruhaId) ?? "ismeretlen";
    const sorszam = (szamlalo.get(k.ruhaId) ?? 0) + 1;
    szamlalo.set(k.ruhaId, sorszam);
    const fajlnev = k.utvonal.split("/").pop() ?? `${k.id}.jpg`;
    return {
      kep: k,
      azonosito,
      zipUtvonal: `kepek/${biztonsagosNev(azonosito)}/${String(sorszam).padStart(2, "0")}-${fajlnev}`,
    };
  });

  const most = new Date();

  const olvassEl = [
    "NÉPVISELET LELTÁR — TELJES BIZTONSÁGI MENTÉS",
    `Készült: ${formatDateTime(most)}`,
    `Tartalom: ${ruhak.length} ruha, ${kepek.length} kép, ${szemelyek.length} személy, ${kolcsonzesek.length} kölcsönzés, ${naplo.length} naplóbejegyzés.`,
    "",
    "MAPPÁK ÉS FÁJLOK",
    "  adatok/leltar.xlsx          — a teljes leltár Excelben (ez a legkényelmesebb áttekintéshez)",
    "  adatok/*.csv                — táblánkénti adatok; pontosvesszős, dupla kattintásra megnyílik Excelben",
    "  adatok/teljes-adatbazis.json — minden adat gépileg olvasható formában (visszatöltéshez)",
    "  kepek/<ruha azonosító>/     — az adott ruha fotói, feltöltési sorrendben számozva",
    "  adatok/kepek.csv            — összeköti az adatbázis képrekordjait a kepek/ mappa fájljaival",
    "",
    "VISSZAÁLLÍTÁS / RENDSZERVÁLTÁS",
    "  - A CSV és XLSX fájlok bármilyen táblázatkezelővel (Excel, LibreOffice) olvashatók.",
    "  - A teljes-adatbazis.json és a kepek/ mappa alapján egy fejlesztő bármilyen más",
    "    rendszerbe át tudja tölteni a teljes leltárt — semmi sem kötődik ehhez az alkalmazáshoz.",
    "  - A képek szabványos JPEG fájlok, külön program nélkül megnyithatók.",
    "",
    "Javasolt a mentést rendszeresen (pl. havonta) letölteni és külön helyen (pendrive, felhő) őrizni.",
  ].join("\r\n");

  // CSV-k
  const ruhakCsv = buildCsv(
    ["Azonosító", "Megnevezés", "Tájegység", "Típus", "Állapot", "Státusz", "Kiadva neki", "Megjegyzés", "Képek száma", "Rögzítve", "Módosítva"],
    ruhak.map((r) => [
      r.azonosito,
      r.nev,
      r.tajegyseg.nev,
      r.tipus.nev,
      r.allapot,
      STATUSZ_LABEL[r.statusz] ?? r.statusz,
      r.kolcsonzesek[0]?.szemely.nev ?? "",
      r.megjegyzes,
      r._count.kepek,
      r.createdAt,
      r.updatedAt,
    ])
  );
  const tajegysegekCsv = buildCsv(
    ["Név", "Leírás", "Létrehozva"],
    tajegysegek.map((t) => [t.nev, t.leiras, t.createdAt])
  );
  const tipusokCsv = buildCsv(
    ["Név", "Leírás", "Létrehozva"],
    tipusok.map((t) => [t.nev, t.leiras, t.createdAt])
  );
  const szemelyekCsv = buildCsv(
    ["Név", "Megjegyzés", "Létrehozva"],
    szemelyek.map((sz) => [sz.nev, sz.megjegyzes, sz.createdAt])
  );
  const kolcsonzesekCsv = buildCsv(
    ["Ruha azonosító", "Személy", "Kiadás ideje", "Visszavétel", "Megjegyzés"],
    kolcsonzesek.map((k) => [
      k.ruha.azonosito,
      k.szemely.nev,
      k.kiadasIdeje,
      k.visszavetel,
      k.megjegyzes,
    ])
  );
  const kepekCsv = buildCsv(
    ["Ruha azonosító", "Fájl a mentésben", "Eredeti URL", "Feltöltve"],
    kepTervek.map((t) => [t.azonosito, t.zipUtvonal, t.kep.url, t.kep.createdAt])
  );
  const naploCsv = buildCsv(
    ["Időpont", "Felhasználó", "Művelet", "Célpont", "Részletek"],
    naplo.map((n) => [n.createdAt, n.felhasznalo, n.muvelet, n.celpont, n.reszletek])
  );

  const teljesJson = JSON.stringify(
    {
      mentes: {
        idopont: most.toISOString(),
        alkalmazas: "Népviselet Leltár",
        formatum: 1,
      },
      tajegysegek,
      tipusok,
      szemelyek,
      ruhak,
      kepek,
      kolcsonzesek,
      naplo,
    },
    null,
    2
  );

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
  const xlsxBuffer = Buffer.from(await workbook.xlsx.writeBuffer());

  await prisma.naplo
    .create({
      data: {
        felhasznalo: session.user?.email ?? session.user?.name ?? "ismeretlen",
        muvelet: "MENTÉS",
        celpont: "Teljes adatbázis + képek (ZIP)",
        reszletek: `${ruhak.length} ruha, ${kepek.length} kép`,
      },
    })
    .catch(() => null);

  const archive = new ZipArchive({ zlib: { level: 6 } });
  archive.on("warning", (err) => console.warn("Mentés figyelmeztetés:", err));

  // A választ azonnal streameljük; a feltöltögetés a háttérben fut, így a
  // memóriahasználat sok kép esetén is korlátos marad.
  const body = Readable.toWeb(archive) as unknown as ReadableStream<Uint8Array>;

  void (async () => {
    try {
      archive.append(olvassEl, { name: "OLVASS-EL.txt" });
      archive.append(xlsxBuffer, { name: "adatok/leltar.xlsx", store: true });
      archive.append(ruhakCsv, { name: "adatok/ruhak.csv" });
      archive.append(tajegysegekCsv, { name: "adatok/tajegysegek.csv" });
      archive.append(tipusokCsv, { name: "adatok/tipusok.csv" });
      archive.append(szemelyekCsv, { name: "adatok/szemelyek.csv" });
      archive.append(kolcsonzesekCsv, { name: "adatok/kolcsonzesek.csv" });
      archive.append(kepekCsv, { name: "adatok/kepek.csv" });
      archive.append(naploCsv, { name: "adatok/naplo.csv" });
      archive.append(teljesJson, { name: "adatok/teljes-adatbazis.json" });

      const hibak: string[] = [];
      if (isStorageConfigured()) {
        const storage = getStorageClient();
        for (const terv of kepTervek) {
          try {
            const { data, error } = await storage.storage
              .from(KEPEK_BUCKET)
              .download(terv.kep.utvonal);
            if (error || !data) throw error ?? new Error("üres válasz");
            const buf = Buffer.from(await data.arrayBuffer());
            // A JPEG már tömörített, ne tömörítsük újra (store) — gyorsabb.
            archive.append(buf, { name: terv.zipUtvonal, store: true });
          } catch (e) {
            hibak.push(
              `${terv.zipUtvonal} — nem sikerült letölteni (${e instanceof Error ? e.message : "ismeretlen hiba"})`
            );
          }
        }
      } else {
        hibak.push(
          "A képtároló (Supabase Storage) nincs konfigurálva, ezért a mentés képeket nem tartalmaz."
        );
      }

      if (hibak.length > 0) {
        archive.append(hibak.join("\r\n"), { name: "kepek-hibak.txt" });
      }

      await archive.finalize();
    } catch (e) {
      console.error("Mentés hiba:", e);
      archive.destroy(e instanceof Error ? e : new Error(String(e)));
    }
  })();

  const filename = `nepviselet-leltar-mentes-${formatDate(most).replace(/\./g, "-")}.zip`;

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
