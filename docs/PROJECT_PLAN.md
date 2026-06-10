# Népviselet Leltározó Webalkalmazás - Projekt Dokumentáció és Fejlesztési Terv

Ez a dokumentum a Népviselet Leltározó program specifikációját, technológiai hátterét és fejlesztési tervét tartalmazza. Az AI és a fejlesztő folyamatosan ezen dokumentum alapján dolgozik, és bővíti azt a projekt előrehaladtával.

## 1. A projekt célja
Egy olyan reszponzív, elsősorban mobil eszközökre is optimalizált webalkalmazás létrehozása, amellyel egyszerűen, hatékonyan és biztonságosan leltározhatók, nyomon követhetők a népviseleti ruhák. Képes kezelni a kikölcsönzést, a raktárkészletet, fotókat a ruhákról, valamint többféle felhasználói jogosultságot.

## 2. Főbb funkciók és specifikációk
*   **Webalkalmazás**: Böngészőből és mobiltelefonról is elérhető, telepítést nem igénylő Progressive Web App (PWA) jellegű felület.
*   **Regisztrációs rendszer és Jogosultságok**:
    *   **Admin**: Teljes hozzáférés, hozzáadás, módosítás, törlés (CRUD) az adatbázisban.
    *   **Vendég**: Csak olvasási (read-only) jogosultság (pl. megnézni, van-e egy adott ruha készleten).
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
    *   Gyorskeresés név, típus, tájegység, azonosító vagy állapot alapján.
*   **Biztonság és Adatmentés**:
    *   Adatok biztonságos, titkosított tárolása.
    *   Importálási és exportálási lehetőség (pl. CSV, Excel vagy JSON formátumban) biztonsági mentések céljából.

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

1.  **Tervezés és Dokumentáció (Jelenlegi fázis)**: Követelmények pontosítása, tech stack kiválasztása.
2.  **Környezet Setup**: Next.js projekt inicializálása, Tailwind és Prisma konfiguráció. Adatbázis felhő (pl. Supabase) bekötése.
3.  **Adatbázis Tervezés**: Táblák (User, Ruha, Tajegyseg, Tipus) létrehozása.
4.  **Autentikáció**: Bejelentkezés, regisztráció és jogkörök leprogramozása.
5.  **Alapvető CRUD és Képek**: Ruhák feltöltése kamerával, listázás, módosítás, törlés.
6.  **Keresés és Kölcsönzés (Leltár logikák)**: Állapotok kezelése (kiadva/raktáron). Szűrési funkciók.
7.  **Extra Funkciók**: QR kód generálás, adat exportálás (Excel/CSV).
8.  **Tesztelés és Finomhangolás**: Mobilos UI tökéletesítése, betöltési sebesség, konkurens kérések tesztelése.
9.  **Élesítés**: Deploy a Vercel-re és a Rackhost domain bekötése.

## 6. Szabályok és Fejlesztési Megállapodások
*   Folyamatos dokumentáció-frissítés (Docs as Code). Ezt a fájlt, és a későbbieket (PL: `docs/COMPONENTS.md`) módosítani kell, ha új funkció kerül be.
*   Reszponzivitás elve: *Mobile-first* megközelítés (tervezzük meg először a telefonos nézetet a gyors fotózáshoz, utána az asztali nézetet).
*   A magyar ékezetes karakterek tökéletes használata forráskódban, UI-on és dokumentációkban egyaránt a felhasználói élményért.