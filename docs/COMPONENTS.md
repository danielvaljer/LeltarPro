# UI Komponensek és Megjelenítés

## Keretrendszer
*   **Stílus**: Tailwind CSS v4 + Shadcn UI (base-ui alapokon)
*   **Ikonok**: `lucide-react`

## Shadcn alap komponensek (`src/components/ui/`)
`Button`, `Card`, `Badge`, `Input`, `Label`, `Table`, `Select`, `Textarea`, `Dialog`, `Skeleton`

## Téma (bézs + sötét mód)
*   **Paletta**: meleg földszín / bézs (`globals.css` — oklch változók a `:root`-ban és `.dark`-ban).
*   **Sötét mód**: `next-themes` (`theme-provider.tsx`), váltógomb a fejlécben (`theme-toggle.tsx`, nap/hold ikon). Alapértelmezés: világos.
*   **Témaváltás-átmenet (villogásmentes)**: a `globals.css` base-rétegében `* { transition: background-color, border-color 0.3s }` — a **felületek** finoman átúsznak, a **szöveg azonnal vált**. Így nincs szöveg-villogás (a korábbi `color` átmenet ütközött a gombok `transition-all`-jával).
*   **Skeleton betöltés**: `dashboard/loading.tsx`, `dashboard/kategoriak/loading.tsx`, `dashboard/naplo/loading.tsx` — navigáció közben pulzáló vázlat.
*   **Kurzor**: a Tailwind v4 preflight default kurzorát globális szabály állítja vissza mutatóra a gombokon.

## Saját komponensek (`src/components/`)
| Komponens | Leírás |
| --- | --- |
| `login-form.tsx` | Bejelentkező űrlap brandinggel, hibaüzenettel és pending állapottal (`useActionState`). |
| `register-form.tsx` | Regisztrációs űrlap ugyanazzal a vizuális nyelvvel. |
| `nav-menu.tsx` | **Reszponzív navbar**: `sm` felett vízszintes linkek, telefonon **hamburger menü** (lenyíló panel: Leltár / Kategóriák ADMIN-nak / Kijelentkezés). |
| `search-input.tsx` | Debounce-olt (300 ms) azonnali kereső, ami az URL `?q=` paraméterét frissíti. Az első renderkor nem navigál (nincs felesleges loading villogás). |
| `ruha-dialog.tsx` | **Egységes** felugró űrlap ruha **létrehozásához és módosításához** (a `ruha` prop megléte dönti el a módot). Trigger render-prop mintával. Mobilon görgethető. Edit módban tartalmazza a `KepKezelo` galériát. A `Select`-eknek átadja az `items` (value→label) mappinget, hogy a triggeren a **név** jelenjen meg az ID helyett. |
| `kep-kezelo.tsx` | **Fotó-galéria** (admin): „Fotózás” (telefon kamera, `capture="environment"`) és „Tallózás” gomb, böngészős tömörítés után feltöltés (`uploadKep`), meglévő képek rácsban törlés gombbal (`deleteKep`). |
| `new-ruha-button.tsx` | Kliens wrapper az „Új tétel” gombhoz (a `RuhaDialog`-ot create módban nyitja). |
| `ruha-row-actions.tsx` | Egy ruhasorhoz tartozó Módosít + Törlés + Kiadás/Visszavétel műveletek. `compact` módban ikonos (mobil kártya). |
| `delete-ruha-button.tsx` | Törlés megerősítő dialógussal (véletlen koppintás ellen mobilon). |
| `add-kategoria-form.tsx` | Tájegység/típus/személy hozzáadó űrlap (admin). Sikeres mentés után `form.reset()`. |
| `delete-kategoria-button.tsx` | Kategória törlés; tiltott, ha hivatkozik rá ruha/kölcsönzés. |
| `filter-bar.tsx` | Szűrősáv: debounce-olt szöveges keresés + tájegység/típus/státusz/személy lenyílók; URL-param alapú. |
| `ruha-lista.tsx` | A leltárlista kliens komponense: többes kijelölés, tömeges törlés/kiadás, lapozás (50/oldal), bélyegkép → lightbox. |
| `kiadas-button.tsx` / `visszavetel-button.tsx` | Kölcsönzés kiadása személynek (lenyíló) / visszavétel megerősítéssel. |
| `theme-provider.tsx` / `theme-toggle.tsx` | `next-themes` wrapper + világos/sötét váltógomb a fejlécben. |
| `foto-nezo.tsx` | Lightbox (createPortal): nagyítás, lapozás nyilakkal/billentyűzettel. |

## Képkezelés (Supabase Storage)
*   **Folyamat**: kamera/galéria → `lib/image-compress.ts` (canvas: átméretezés ~1600px, JPEG q0.8) → `uploadKep` server action → Supabase Storage `ruha-kepek` bucket → `Kep` rekord (`url` + `utvonal`).
*   **Tárhely-hatékonyság**: a böngészős tömörítés ~200 KB/kép körüli méretet ad, így a Supabase ingyenes 1 GB-jába több ezer kép fér.
*   **Szerveroldali védelem**: a fel-/letöltés ADMIN-only, max. 5 MB/kép, max. 10 kép/ruha, minden művelet naplózva. A `service_role` kulcs csak szerveroldalon (`lib/storage.ts`, `server-only`).
*   **Listanézet**: az első kép bélyegképként jelenik meg a kártyán és a táblázatban (`next/image`), kép hiányában placeholder ikon.

## Felületek (oldalak)
1.  **Bejelentkezés (`/`)**: Belépési pont. Saját, teljes képernyős elrendezés navbar nélkül, meleg gradiens háttérrel.
2.  **Regisztráció (`/register`)**: Új vendég felhasználó (név, e-mail, jelszó + megerősítés).
3.  **Leltár (`/dashboard`)**: A fő készletnézet.
    *   **Reszponzív megjelenítés**: mobilon **kártyás** lista, `md` felett **táblázat** (a `PROJECT_PLAN` elvárása szerint).
    *   Azonnali kereső, üres állapot kezelés.
    *   Az „Új tétel”, „Módosít”, „Törlés” gombok **csak ADMIN** szerepkörnek jelennek meg.
4.  **Kategóriák (`/dashboard/kategoriak`)**: Tájegységek, típusok és személyek kezelése. **Csak ADMIN** érheti el (egyébként átirányít a dashboardra).
5.  **Napló (`/dashboard/naplo`)**: Audit log — minden naplózott művelet (ki, mikor, mit) időrendben, művelet szerinti szűrő-chipekkel és lapozással (50/oldal). Reszponzív (mobil kártya / asztali táblázat). Tiszta szerver komponens. **Csak ADMIN**.
6.  **Fejléc (Navbar)**: Csak bejelentkezve jelenik meg. Tartalmaz: Leltár link, ADMIN-nak Kategóriák és Napló link, témaváltó, Kijelentkezés. Az auth oldalak (`/`, `/register`) navbar nélküliek.

## Megjelenítési szabályok
*   **Mobile-first**: minden nézetet előbb telefonra tervezünk. A táblázat sosem csordulhat túl mobilon — helyette kártya.
*   **Szerepkör-alapú UI**: a Vendég (GUEST) csak olvashat; minden módosító gomb ADMIN-only, és a szerveroldali action is ellenőrzi a szerepkört.
*   **Opcionális mezők**: a ruha `nev` (megnevezés) és `allapot` mező opcionális — üres név helyett „Névtelen tétel” jelenik meg.

## Hozzáférés és átirányítás
*   A `dashboard` és aloldalai csak bejelentkezés után érhetők el (`middleware.ts`).
*   Bejelentkezett felhasználónál a `/` és `/register` automatikusan a `dashboard`-ra irányít.
*   A `/dashboard/kategoriak` és minden ruha-módosító művelet ADMIN szerepkört igényel.

## Export és biztonsági mentés
*   **Excel (`/api/export`)**: minden bejelentkezett felhasználónak. A dashboard aktuális szűrőivel kérdez le (lapozás nélkül), formázott `leltar-ÉÉÉÉ-HH-NN.xlsx`-et ad. Közös építő: `lib/leltar-excel.ts`.
*   **Teljes mentés (`/api/backup`, csak ADMIN)**: egyetlen ZIP, streamelve. Tartalma: `OLVASS-EL.txt`, `adatok/leltar.xlsx`, táblánkénti CSV-k (pontosvessző + UTF-8 BOM → magyar Excel dupla kattintásra olvassa), `adatok/teljes-adatbazis.json` (gépi visszatöltéshez), és **minden fotó** a `kepek/<azonosító>/` mappákban. A `kepek.csv` köti össze a DB-rekordokat a fájlokkal. Rendszerfüggetlen: bármely táblázatkezelővel/fájlkezelővel használható, fejlesztő bármilyen másik rendszerbe áttöltheti.

*Várható bővítések: élesítés (Vercel deploy + Rackhost domain), mobil-UI további finomhangolás.*
