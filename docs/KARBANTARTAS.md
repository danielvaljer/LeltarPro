# Karbantartási útmutató

Ez a dokumentum ahhoz ad támpontot, hogy a projektet később egyedül (vagy egy AI
asszisztenssel) könnyen tovább tudd fejleszteni: hol mi lakik, mik a bevett
minták, és konkrét receptek a leggyakoribb módosításokhoz.

---

## A projekt térképe

| Hely | Mi van ott |
|---|---|
| `prisma/schema.prisma` | Az adatmodell (User, Ruha, Tajegyseg, Tipus, Szemely, Kolcsonzes, Kep, Naplo, AuthToken). **Minden adatváltozás itt kezdődik.** |
| `src/app/` | Az oldalak (App Router). Egy mappa = egy útvonal; `page.tsx` az oldal, `loading.tsx` a skeleton. |
| `src/app/api/export/route.ts` | Excel-export végpont |
| `src/app/api/backup/route.ts` | Teljes mentés (ZIP: Excel + CSV-k + JSON + képek) |
| `src/lib/actions.ts` | Ruha CRUD server actionök + bejelentkezés |
| `src/lib/admin-actions.ts` | Kategóriák (tájegység/típus/személy) CRUD |
| `src/lib/kolcsonzes-actions.ts` | Kiadás / visszavétel |
| `src/lib/bulk-actions.ts` | Tömeges műveletek |
| `src/lib/auth-actions.ts` | Regisztráció, kijelentkezés |
| `src/lib/account-actions.ts` | E-mail megerősítés, jelszó-visszaállítás/-módosítás, fióktörlés |
| `src/lib/tokens.ts` | Egyszer használatos e-mail tokenek (hash-elve tárolva) |
| `src/lib/email.ts` | Resend e-mail küldés (kulcs nélkül: konzolra ír) |
| `src/lib/leltar-excel.ts` | Excel/CSV oszlopdefiníciók — export ÉS mentés is ezt használja |
| `src/components/` | React komponensek; `src/components/ui/` a shadcn alap-elemek |
| `src/auth.ts` | Auth.js (NextAuth v5) konfiguráció |
| `src/proxy.ts` | Útvonalvédelem (a /dashboard csak belépve érhető el) |
| `scripts/check-users.js` | Gyors diagnosztika: felhasználók + megerősítési állapot kiírása |

## Kőbe vésett szabályok (ne szegd meg!)

1. **Prisma v5 marad** — a v7 hibás volt ezzel a projekttel, NE frissítsd.
2. Prisma kliens mindig a singletonból: `import { prisma } from "@/lib/prisma"`.
3. **Minden** adatot módosító server action elején jogosultság-ellenőrzés
   (`session.user.role === "ADMIN"`), a végén `revalidatePath()` + `prisma.naplo`
   bejegyzés.
4. `"use server"` fájlból CSAK async függvényt exportálj (konstansokat külön
   fájlba, lásd `src/lib/auth-constants.ts`).
5. Témaváltás: a View Transitions (theme-toggle.tsx) + `disableTransitionOnChange`
   (layout.tsx) páros EGYÜTT működik — egyiket se vedd ki, és ne adj globális
   `* { transition }` CSS-t (villogó szöveg lesz tőle).
6. `archiver` v8: `import { ZipArchive } from "archiver"` (named export!) és NEM
   kerülhet a `serverExternalPackages`-be. Az `exceljs` viszont ott marad.
7. A `SUPABASE_SERVICE_ROLE_KEY` csak szerveren használható (`import "server-only"`).
8. Új színeknél mindig adj `dark:` variánst is, vagy használd a téma-tokeneket
   (`bg-card`, `text-muted-foreground` stb.) — azok maguktól témakövetők.

## Recept: mező eltávolítása (példa: a ruha „állapot" mezője)

Egy mező kivétele mindig ugyanaz a séma → kód → adatbázis sorrend. Az `allapot`
mezőnél konkrétan:

1. **Séma**: `prisma/schema.prisma` → a `Ruha` modellből töröld az `allapot` sort.
2. **Generálás**: `npx prisma generate` — a TypeScript ezután magától megmutatja
   (piros aláhúzással / `npx tsc --noEmit` hibákkal) az ÖSSZES helyet, ami még
   használja. Jelenleg ezek:
   - `src/lib/actions.ts` — `RuhaInput` típus + `parseRuhaForm` (62., 83. sor körül)
   - `src/components/ruha-dialog.tsx` — űrlapmező + `ALLAPOT_JAVASLATOK` lista
   - `src/components/ruha-lista.tsx` — típus + badge (mobil) + táblázatcella
   - `src/app/dashboard/page.tsx` — a lekérdezett mezők listája
   - `src/lib/leltar-excel.ts` — Excel oszlop
   - `src/app/api/export/route.ts` és `src/app/api/backup/route.ts` — export sorok
3. **Ellenőrzés**: `npx tsc --noEmit` és `npm run lint` legyen hibátlan,
   `npm run build` menjen át.
4. **Adatbázis**: `npx prisma db push` — ⚠ ez VÉGLEG törli az oszlopot az
   adatokkal együtt. Előtte tölts le egy teljes mentést az appból (Mentés gomb)!
5. Élesben: `git push` után a Vercel újradeployol.

Új mező hozzáadása ugyanez visszafelé: séma → `db push` → `generate` → űrlap
(`ruha-dialog.tsx`) → mentés (`actions.ts` `parseRuhaForm`) → megjelenítés
(`ruha-lista.tsx`) → exportok (ha kell az Excelben is).

## Recept: új oldal hozzáadása

1. `src/app/dashboard/ujoldal/page.tsx` — másold egy meglévő oldal felépítését
   (pl. `naplo/page.tsx`: auth-ellenőrzés, `force-dynamic`, Card-os layout).
2. Adj hozzá `loading.tsx`-et (skeleton) ugyanabba a mappába.
3. Link a navigációba: `src/components/nav-menu.tsx` (asztali ÉS mobil rész!).

## Gyakori parancsok

| Parancs | Mire jó |
|---|---|
| `npm run dev` | Fejlesztői szerver (http://localhost:3000) |
| `npm run build` | Éles build próba — push előtt érdemes |
| `npx tsc --noEmit` | Típusellenőrzés |
| `npm run lint` | ESLint |
| `npx prisma db push` | A séma érvényesítése az adatbázison |
| `npx prisma generate` | Prisma kliens újragenerálása sémamódosítás után |
| `npx prisma studio` | Adatbázis-böngésző a böngészőben (pl. szerepkör átállítása) |
| `node scripts/check-users.js` | Felhasználók és megerősítési állapotuk listázása |

## Admin jog adása

Supabase SQL Editor:
```sql
UPDATE "User" SET role = 'ADMIN' WHERE email = 'valaki@email.hu';
```
vagy `npx prisma studio` → User tábla → role mező átírása.
