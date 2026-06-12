# Projekt Átadás és Memória Kimentés (Claude Code számára)

Ez a dokumentum a "Népviselet Leltározó Webalkalmazás" projekt eddigi előrehaladását, technológiai döntéseit és az aktuális állapotot tartalmazza, hogy egy másik AI asszisztens (pl. Claude) zökkenőmentesen át tudja venni a fejlesztést.

## 1. Technológiai Stack és Setup
A projekt egy modern, App Router-alapú Next.js architektúrára épül, hogy reszponzív (PWA jellegű) és mobilbarát legyen a terepi ruhainventarizáláshoz.

*   **Keretrendszer**: Next.js 16 (App Router) + React
*   **Nyelv**: TypeScript
*   **Stílusozás**: Tailwind CSS v4 + Shadcn UI (Component Library)
*   **Adatbázis ORM**: Prisma (v5.22.0 stabil verzió – *fontos: a v7 hibás volt, ezért 5-ös van fent!*)
*   **Adatbázis szerver**: Supabase (PostgreSQL), `pgbouncer` Transaction Pooler-rel konfigurálva az `.env`-ben.
*   **Autentikáció**: Auth.js (NextAuth beta) Credentials providerrel, `bcryptjs` jelszó-titkosítással.

## 2. Meglévő Adatbázis Séma (`prisma/schema.prisma`)
Már fut a Supabase szerveren, szinkronban van a lokális Prisma klienssel.
*   **User**: Fiókok (`email`, titkosított `password`, `role`: `ADMIN` vagy `GUEST`).
*   **Ruha**: Alap tábla (`nev`, `azonosito`, `allapot`, `statusz` enum: `RAKTARON/KIADVA/SELEJTEZVE`, `kepUrl`, `megjegyzes`).
*   **Tajegyseg**: Tábla a tájegységeknek (pl. Kalocsai, Matyó).
*   **Tipus**: Tábla a ruhadarab típusoknak (pl. Párta, Pruszlik).
*   **Kolcsonzes**: Kinek, hova, mikor lett kiadva egy gúnya, mikor hozták vissza.
*   **Naplo (Audit Log)**: Minden lényeges művelet rögzítésére szolgáló tábla (`felhasznalo`, `muvelet`, `celpont`, `reszletek`).

*Jelenlegi teszt admin hozzáférés az adatbázisban:*
*   Email: `admin@leltar.hu`
*   Jelszó: `admin123`

## 3. Elkészült Funkciók és Fájlok

### 3.1. Autentikáció és Biztonság
*   `src/auth.ts`: Auth.js konfiguráció. Biztonsági `AUTH_SECRET` generálva lett, a jelszavakat `bcrypt`-el hasheli. Beállítottuk, hogy a sessionben elérhető legyen a `role` és az `id`.
*   `src/middleware.ts`: Védett útvonalak! A `/dashboard` oldal csak belépve érhető el, aki nincs belépve, azt visszadobja a `/`-re. Aki be van jelentkezve, az pedig nem látja a login/regisztrációs oldalakat, hanem rögtön a `dashboard`-on landol.
*   `src/lib/actions.ts` & `src/lib/auth-actions.ts`: Server actionok a bejelentkezéshez (NextAuth `signIn()`), kijelentkezéshez, és biztonságos adatbázissor-létrehozáshoz (Regisztráció, minimum 8 karakteres jelszóvédelemmel, Audit Log rögzítéssel).

### 3.2. Felületek (Frontend)
A Shadcn UI komponensek letöltésre kerültek (`npx shadcn@latest add ...`), de a projekt Tailwind CSS v4-et használ. A UI esztétikailag javítva lett, nincsenek aránytalan térközök.

*   `src/app/layout.tsx`: Globális Navbar (Fejléc). Kijelentkezés gomb (ha be van lépve a user), illetve navigációs linkek.
*   `src/app/page.tsx`: Gyönyörű Bejelentkezés oldal.
*   `src/app/register/page.tsx`: Regisztrációs oldal (jelszó ellenőrzéssel és error state-ekkel).
*   `src/app/dashboard/page.tsx`: A fő **Leltár és Készletnyilvántartó**.
    *   Közvetlen `prisma.ruha.findMany` SSR lekérdezéssel tölti be az adatokat.
    *   Asztali / mobil reszponzív Shadcn Táblázattal (`Table`).
    *   Üres állapot (Empty State) felülettel, ha nincs találat.
*   `src/components/search-input.tsx`: Egy **Debounced Client-side Keresősáv**. Késleltetett gépelés-érzékeléssel frissíti az URL `?q=` paraméterét, így a `page.tsx` SSR azonnal leszűri a táblázatot.
*   Ikonok: A gombokban `lucide-react` ikonokat (kivitel, új tétel) használunk.

## 4. Jelenlegi állapot (Ahol megálltunk)
*   A Dashboard betölt (`/dashboard`), viszont mivel a Supabase adatbázis tegnap lett elindítva, **a `Ruha`, `Tajegyseg` és `Tipus` táblák még teljesen üresek**. (A felhasználót kivéve). 
*   **Emiatt a Leltár táblázat jelenleg egy üres, designos "Nincs találat" dobozt mutat jelenleg.**
*   *Előkészítve, de még nem telepítve/kidolgozva:* Shadcn `Dialog` (felugró ablak), `Select` (legördülő) és `Textarea` letöltésre kerültek a szerveren, fel vannak készítve arra, hogy meg lehessen írni velük az **"Új Tétel Hozzáadása"** modális (felugró) ablak formját.

## 5. Teendők a következő AI (Claude) számára
**Ahonnan folytatni kell a fejlesztést:**

1.  **"Új Ruha / Tétel" felugró ablak (Dialog)**: A `/dashboard` oldalon található "Új tétel" gombhoz egy kliens oldali vagy Next.js Server Action formot kell csatlakoztatni (Shadcn Dialog használatával), amivel ruhákat lehet ténylegesen feltölteni az adatbázisba (és hozzá kapcsolódó tájegységeket, típusokat is ki lehessen választani).
2.  **Képfeltöltés (Supabase Storage)**: A ruha rögzítésébe bele kell kódolni a telefonos kamerás képkészítést és feltöltést a Supabase Storage vödrébe. (Jelenleg a `kepUrl` csak string az adatbázisban).
3.  **Törlés / Módosítás Gombok funkciói**: A táblázatban a "Módosít" gombok mögé logikát (Server action-t) kell tenni.
4.  **Kölcsönzés & Naplózás View**: Csinálni kell egy felületet, ahol a ruhák kölcsönzése rögzíthető (Állapotváltás: Raktáron -> Kiadva), és az Excel exportnak befejezni a gombját (pl. `xlsx` könyvtárral).

## 6. Emlékeztetők a kódbázishoz
*   A Prisma klienst mindig a `import { prisma } from "@/lib/prisma"` elérési útvonalról kell meghívni Next.js környezetben (ezt a singleton fájlt már megírtuk).
*   Minden módosító (Write/Update/Delete) Server Action végén fel kell venni az eseményt a `prisma.naplo` táblába a nyomonkövethetőség miatt!
*   A felület kötelezően maradjon mobil-kompatibilis, Tailwind class-okkal dolgozunk!

*Hajrá a további fejlesztéshez!*