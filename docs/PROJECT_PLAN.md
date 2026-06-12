# Népviselet Leltározó Webalkalmazás - Projekt Dokumentáció és Fejlesztési Terv

Ez a dokumentum a Népviselet Leltározó program specifikációját, technológiai hátterét és fejlesztési tervét tartalmazza. Az AI és a fejlesztő folyamatosan ezen dokumentum alapján dolgozik, és bővíti azt a projekt előrehaladtával.

## 1. A projekt célja
Egy olyan reszponzív, elsősorban mobil eszközökre is optimalizált webalkalmazás létrehozása, amellyel egyszerűen, hatékonyan és biztonságosan leltározhatók, nyomon követhetők a népviseleti ruhák. Képes kezelni a kikölcsönzést, a raktárkészletet, fotókat a ruhákról, valamint többféle felhasználói jogosultságot.

## 2. Főbb funkciók és specifikációk
*   **Webalkalmazás**: Böngészőből és mobiltelefonról is elérhető, telepítést nem igénylő Progressive Web App (PWA) jellegű felület.
*   **Regisztrációs rendszer és Jogosultságok**:
    *   **Admin**: Teljes hozzáférés, hozzáadás, módosítás, törlés (CRUD) az adatbázisban.
    *   **Vendég**: Csak olvasási (read-only) jogosultság (pl. megnézni, van-e egy adott ruha készleten).
    *   Külön **bejelentkezés** (`/`) és **regisztráció** (`/register`) oldal.
    *   Biztonságos kijelentkezés gomb a fejlécben.
    *   Védett útvonal-kezelés: a `dashboard` oldal kizárólag bejelentkezve érhető el.
*   **Adatmodell és Kategóriák**:
    *   Tájegységek (pl. Kalocsai, Matyó, Széki) rendelése a ruhákhoz.
    *   Ruhadarab típusok (pl. Párta, Pruszlik, Bőgatya, Melles) hozzárendelése.
*   **Felhasználói Élmény (UX/UI)**:
    *   Jól optimalizált, reszponzív felület.
    *   Hatékony navigáció.
    *   Megfelelő, mobilbarát táblázat nézet (pl. összecsukható/kártyás nézet mobilon, táblázat asztali gépen).
*   **Adatbázis műveletek (CRUD)**:
    *   Ruhák rögzítése, meglévők módosítása, selejtezett ruhák törlése/archiválása.
*   **Leltár állapot**:
    *   Leltárban lévő (elérhető) és kiadott (kikölcsönzött/használatban lévő) státuszok.
*   **Konkurenciakezelés**:
    *   Párhuzamos adatmodosítások megakadályozása (Optimistic Locking / tranzakciókezelés) arra az esetre, ha ketten egyszerre módosítanák ugyanazt a ruhát.
*   **Kódgenerátor**:
    *   Egyedi azonosítókhoz vonalkód vagy QR kód generálása (opcionálisan használható és nyomtatható).
*   **Képkezelés**:
    *   Képek csatolása egyenesen a telefon kamerájából. Folyamat: fotózás -> automatikus optimalizálás / tömörítés -> felhő alapú mentés.
*   **Keresés és Szűrés**:
    *   Gyorskeresés (Instant search) név, típus, tájegység, azonosító vagy állapot alapján. A gépelés pillanatában azonnal szűrődik a táblázat (kliens oldali vagy gyorsított szerver oldali keresés).
*   **Naplózási rendszer (Audit Log)**:
    *   Minden művelet visszakövethető: ki, mikor, mit módosított, törölt vagy hozott létre az adatbázisban (biztonsági és átláthatósági okokból).
*   **Biztonság és Adatmentés**:
    *   Adatok biztonságos, titkosított tárolása (Supabase felhő).
    *   Beépített CSV/Adatbázis export a Supabase felületén (hozzá nem értők is egy kattintással elérhetik Excelben).
    *   Külön "Excel letöltés/Exportálás" gomb az admin felületen, amely egy táblázatkezelővel könnyen olvasható fájlt generál a laikusok számára is. Mivel a rendszer akár tízezres nagyságrendű tételt is gond nélkül kezel, a 100-200 db ruha tárolása és lekérdezése villámgyors lesz.

## 3. Technológiai Javaslat (Tech Stack)
A legmodernebb, leghatékonyabb webes technológiák a jelenlegi célokra:

*   **Frontend & Full-stack keretrendszer: Next.js (React)**
    *   Kiváló teljesítmény, beépített API route-ok.
    *   SSR (Server-Side Rendering) a gyors betöltődésért.
*   **Stílus és UI: Tailwind CSS + Shadcn UI**
    *   Nagyon gyors UI fejlesztés, reszponzív dizájn. Kész, akadálymentesített táblázat és űrlap komponensek.
*   **Adatbázis: PostgreSQL + Prisma ORM / Drizzle ORM**
    *   Relációs adatbázis (kiváló a tájegységek, típusok és ruhák kapcsolatainak kezelésére).
    *   Megoldja az egyidejű módosítások problémáját (ACID tranzakciók).
    *   Szolgáltató javaslat: **Supabase** (amely ingyenes szinten is nagyon sok mindent ad, vagy Neon).
*   **Autentikáció: Auth.js (NextAuth) vagy Supabase Auth**
    *   Biztonságos bejelentkezés és szerepkör-alapú hozzáférés-szabályozás (RBAC).
*   **Képtárolás (Blob Storage): AWS S3 / Supabase Storage / Uploadthing**
    *   Az alkalmazástól külön futó felhőtárhely. Gyors képletöltés és telefonos feltöltés támogatása.
*   **Hoszting (Szerver és Domain): Vercel**
    *   A Next.js hivatalos megalkotójának hoszting felülete. Extrém gyors és egyszerű konfigurálni.
    *   *Domain*: A Rackhost felületén csak át kell állítani a DNS (névszerver / A record / CNAME) beállításokat a Vercel-hez. Így a magyar domained használható a világszínvonalú szerverrel.

## 4. Mappastruktúra Javaslat (Next.js App Router)
```text
leltarpro/
├── docs/                 # A projekt folyamatosan frissülő dokumentációja
├── prisma/               # Adatbázis sémák és migrációk
├── public/               # Statikus fájlok (ikonok, alapképek)
├── src/
│   ├── app/              # Oldalak (Pages) és routing (pl. /(admin)/leltar, /login, api/...)
│   ├── components/       # Újrafelhasználható UI komponensek (gombok, táblázatok, kártyák)
│   ├── lib/              # Segédfüggvények (pl. db kapcsolat, auth logika, képfeldolgozás)
│   ├── actions/          # Server Actions (biztonságos backend hívások)
│   └── types/            # TypeScript típusdefiníciók
└── package.json          # Függőségek
```

## 5. Fejlesztési Fázisok (Roadmap)

1.  ✅ **Tervezés és Dokumentáció**: Követelmények pontosítása, tech stack kiválasztása.
2.  ✅ **Környezet Setup**: Next.js projekt inicializálása, Tailwind és Prisma konfiguráció. Supabase bekötése.
3.  ✅ **Adatbázis Tervezés**: Táblák (User, Ruha, Tajegyseg, Tipus, Kolcsonzes, Naplo) létrehozása.
4.  ✅ **Autentikáció**: Bejelentkezés, regisztráció, kijelentkezés, dashboard védelem, szerepkörök (ADMIN/GUEST).
5.  ✅ **Alapvető CRUD és Képek**:
    *   ✅ Ruha **létrehozás** (egységes dialog), **módosítás**, **törlés** (megerősítéssel) — minden módosítás ADMIN-only + naplózva.
    *   ✅ Kategóriák (tájegység/típus) kezelő admin oldal.
    *   ✅ Reszponzív leltárnézet: mobilon kártya, asztalon táblázat.
    *   ✅ A `nev` és `allapot` mezők opcionálissá téve (DB szinten is `String?`).
    *   ✅ **Reszponzív navbar**: telefonon hamburger menü (Leltár / Kategóriák / Kijelentkezés).
    *   ✅ **Képfeltöltés telefon kamerából** (Supabase Storage): több kép/ruha galéria, böngészős tömörítés (~1600px / JPEG q0.8) feltöltés előtt, bélyegkép a listában. Új `Kep` tábla (1-n a `Ruha`-hoz, `onDelete: Cascade`).
6.  ✅ **Keresés és Kölcsönzés**: Keresés ✅. Kölcsönzés ✅ (kiadás/visszavétel, aktív kölcsönző megjelenítve). Személyek kezelése ✅. Többes kijelölés + tömeges műveletek ✅. Szűrők (tájegység, típus, státusz, személy) ✅. Lapozás (50/oldal) ✅.
7.  ✅ **Extra Funkciók**: ✅ Excel export (`exceljs`, `/api/export` route handler — a szűrt nézet tölthető le, naplózva). ✅ **Teljes biztonsági mentés** (`/api/backup`, csak ADMIN): egyetlen ZIP — Excel + táblánkénti CSV-k + teljes JSON + **minden fotó** `kepek/<azonosító>/` mappákban + OLVASS-EL.txt. Streamelt (archiver v8), naplózott. *(A QR kód kifejlesztve, majd felhasználói kérésre eltávolítva — nem volt rá szükség.)*
8.  ✅ **Naplózási rendszer (Audit Log) nézet**: `/dashboard/naplo` (csak ADMIN) — minden naplózott művelet időrendben, művelet szerinti szűrővel és lapozással; reszponzív. Navbar „Napló" link.
9.  🔄 **Tesztelés és Finomhangolás**: ✅ **UI/UX**: bézs (meleg földszín) téma, kapcsolható **sötét mód** (`next-themes`, téma váltó a fejlécben, `defaultTheme="light"`), villogásmentes témaváltás (felület-fade + szöveg snap), **skeleton** betöltés (`loading.tsx` + `ui/skeleton.tsx`), finom effektek (fade-in, menü-animáció), gomb-kurzor javítás (Tailwind v4 preflight). ⬜ Mobilos UI további csiszolása, konkurens kérések tesztelése.
10. ⬜ **Élesítés**: Deploy a Vercel-re és a Rackhost domain bekötése.

> **Megjegyzés a séma-változásokról**: a `Ruha.nev` és `Ruha.allapot` mezők `String?`-ra módosultak; továbbá új `Kep` tábla (galéria) került be. A változások a `npx prisma db push` paranccsal érvényesültek a Supabase DB-n.

### Képfeltöltés — szükséges manuális beállítás (Supabase)
A képfeltöltés csak akkor működik, ha a Supabase Storage be van állítva:
1. **Bucket**: a Supabase felületén Storage → új **public** bucket `ruha-kepek` néven (vagy állítsd a `SUPABASE_BUCKET` env-et a sajátodra).
2. **Környezeti változók** a `.env`-be:
   - `SUPABASE_URL` — a projekt URL-je (Project Settings → API → Project URL, pl. `https://abcd.supabase.co`)
   - `SUPABASE_SERVICE_ROLE_KEY` — a **service_role** kulcs (Project Settings → API). ⚠️ Titkos, csak szerveroldalon használjuk, soha ne kerüljön a kliensbe.
   - `SUPABASE_BUCKET` *(opcionális)* — ha nem `ruha-kepek` a bucket neve.
3. A `next.config.ts` már engedélyezi a `*.supabase.co/storage/v1/object/public/**` képeket a `next/image`-nek.

> **Megjegyzés (Next 16)**: a `middleware.ts` fájlkonvenció elavult, a build figyelmeztet rá — a javaslat a `proxy.ts`-re átnevezés (külön lépésben).

### Biztonsági mentés és adathordozhatóság
Az adatok két helyen élnek: a **Supabase PostgreSQL**-ben (táblák) és a **Supabase Storage**-ban (fotók). A kettőt a „Mentés" gomb köti össze:
*   **Teljes mentés (ZIP)** — a dashboard „Mentés" gombja (csak ADMIN) letölti az egészet egyetlen fájlban: `adatok/leltar.xlsx` (laikusbarát), táblánkénti CSV-k (magyar Excel-kompatibilis), `teljes-adatbazis.json` (gépi visszatöltéshez), és az **összes fotó** ruha-azonosító szerinti mappákban. A `kepek.csv` rendeli össze a DB-rekordokat a képfájlokkal. **Rendszerváltás esetén** ebből a ZIP-ből bármilyen új rendszerbe áttölthető a leltár, az alkalmazás nélkül is olvasható.
*   **Javasolt gyakorlat**: havonta (vagy nagyobb adatfelvitel után) letölteni és külön helyen (pendrive + felhő) őrizni.
*   **Supabase-szintű mentések** (kiegészítésként): a Supabase felületén Database → Backups (napi automatikus mentés), illetve `pg_dump` a teljes SQL-dumphoz — ezek a nyers adatbázist mentik, képek nélkül.

## 6. Szabályok és Fejlesztési Megállapodások
*   Folyamatos dokumentáció-frissítés (Docs as Code). Ezt a fájlt, és a későbbieket (PL: `docs/COMPONENTS.md`) módosítani kell, ha új funkció kerül be.
*   Reszponzivitás elve: *Mobile-first* megközelítés (tervezzük meg először a telefonos nézetet a gyors fotózáshoz, utána az asztali nézetet).
*   A magyar ékezetes karakterek tökéletes használata forráskódban, UI-on és dokumentációkban egyaránt a felhasználói élményért.