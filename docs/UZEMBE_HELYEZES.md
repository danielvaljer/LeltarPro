# Üzembe helyezés — Vercel + Rackhost domain + Resend e-mail

Ez az útmutató végigvezet az élesítésen. Három részből áll: (1) Vercel deploy,
(2) saját domain bekötése a Rackhostnál, (3) az e-mailes visszaigazolás (Resend)
beüzemelése. Mindhárom a saját fiókjaidat igényli, ezért ezeket neked kell
végigkattintanod — itt minden lépés le van írva.

---

## 1. Vercel deploy

### Előfeltétel
A kód fent van GitHubon (`git push`). A build helyben átmegy (`npm run build`).

### Lépések
1. [vercel.com](https://vercel.com) → bejelentkezés GitHub fiókkal.
2. **Add New… → Project** → válaszd ki a `leltarpro` repót → **Import**.
3. A Framework-öt automatikusan felismeri (Next.js). Build beállítást NEM kell
   módosítani (a `package.json` `postinstall`-ja gondoskodik a Prisma kliensről).
4. **Environment Variables** — másold be ezeket (értékek a helyi `.env`-ből):

   | Név | Érték / megjegyzés |
   |---|---|
   | `DATABASE_URL` | a Supabase pooler URL (ugyanaz, mint helyben) |
   | `DIRECT_URL` | a Supabase direct URL (ugyanaz, mint helyben) |
   | `AUTH_SECRET` | **ÚJ titkot generálj élesre!** PowerShell: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
   | `AUTH_URL` | először a Vercel-domain (pl. `https://leltarpro.vercel.app`), domain bekötése után a saját domain |
   | `SUPABASE_URL` | ugyanaz, mint helyben |
   | `SUPABASE_SERVICE_ROLE_KEY` | ugyanaz, mint helyben (TITKOS) |
   | `SUPABASE_BUCKET` | `ruha-kepek` |
   | `RESEND_API_KEY` | lásd a 3. részt |
   | `EMAIL_FROM` | lásd a 3. részt |

5. **Deploy** gomb. Pár perc múlva él az app a `https://<projekt>.vercel.app` címen.
6. Próbáld ki: belépés, ruha létrehozás, képfeltöltés, Excel export, mentés (ZIP).

### Fontos tudnivalók
- **`AUTH_URL`**: ettől függ, milyen címre mutatnak az e-mailes linkek és a
  bejelentkezési átirányítások. Domainváltáskor mindig frissítsd, majd
  **Redeploy** (a környezeti változó csak új deploynál érvényesül).
- A **mentés (ZIP)** route 300 mp futásidőt kér (`maxDuration = 300`) — a Vercel
  Hobby csomagon ez a Fluid Compute-tal (új projekteknél alapértelmezés) belefér.
- Sémamódosítás (prisma/schema.prisma) után: helyben `npx prisma db push`, majd
  `git push` → a Vercel automatikusan újradeployol.

---

## 2. Saját domain (Rackhost)

1. Vercel → a projekt → **Settings → Domains** → írd be a domaint
   (pl. `leltar.sajatdomain.hu` aldomain vagy `sajatdomain.hu` fődomain).
2. A Vercel ekkor **kiírja a pontos DNS-rekordokat**, amiket be kell állítani.
   Tipikusan:
   - **aldomainhez**: `CNAME` rekord → `cname.vercel-dns.com`
   - **fődomainhez (@)**: `A` rekord → a Vercel által kiírt IP-cím
3. Rackhost ügyfélkapu → a domain **DNS-kezelése** → vedd fel a fenti rekordot.
4. A DNS átfutása után (pár perc – pár óra) a Vercel automatikusan kiállítja az
   SSL-tanúsítványt (https).
5. **Ne felejtsd**: Vercelen az `AUTH_URL`-t írd át a végleges domainre
   (`https://leltar.sajatdomain.hu`) és nyomj Redeploy-t.

---

## 3. E-mail visszaigazolás (Resend) beüzemelése

Az alkalmazás három helyen küld e-mailt: regisztrációs megerősítő link,
elfelejtett-jelszó link, és a bejelentkező oldali „megerősítő újraküldése" gomb.

### Hogyan működik (dióhéjban)
- Regisztrációkor a fiók „megerősítésre vár" állapotú — **belépni csak a levélben
  kapott linkre kattintás után lehet**.
- A linkek 256 bites véletlen tokent tartalmaznak; az adatbázis csak a token
  hash-ét tárolja. A megerősítő link 24 óráig, a jelszó-visszaállító 1 óráig él.
- **Kulcs nélkül is kipróbálható**: ha a `RESEND_API_KEY` üres, az app nem küld
  levelet, hanem a linket a szerver konzoljára írja (`npm run dev` ablakában
  látod) — így helyben végigjátszható az egész folyamat.

### Beüzemelés lépésről lépésre
1. [resend.com](https://resend.com) → regisztrálj (a GitHub fiókkal is lehet).
2. **API Keys → Create API Key** → másold a kulcsot a `.env`-be és a Vercel
   környezeti változókhoz: `RESEND_API_KEY="re_..."`.
3. **Tesztelés saját címre**: domain igazolása NÉLKÜL a Resend csak a saját
   regisztrációs e-mail címedre küld (feladó: `onboarding@resend.dev`).
   Ez fejlesztéshez elég — regisztrálj az appban a saját címeddel, és nézd meg
   a postaládád.
4. **Éles küldés bárkinek** — ehhez igazolt domain kell:
   - Resend → **Domains → Add Domain** → add meg a domaint (pl. `sajatdomain.hu`).
   - A Resend kiír 3-4 DNS-rekordot (DKIM TXT, SPF TXT, esetleg MX) — ezeket a
     Rackhost DNS-kezelőjében vedd fel, ugyanúgy, mint a 2. részben.
   - Pár perc múlva a Resend „Verified"-re vált.
5. Állítsd be a feladót a `.env`-ben és a Vercelen:
   `EMAIL_FROM="Népviselet Leltár <noreply@sajatdomain.hu>"`
6. Redeploy a Vercelen → kész. Ingyenes keret: ~100 e-mail/nap, 3000/hó — egy
   egyesületi leltárnak bőven elég.

### Ellenőrző lista élesítés után
- [ ] Új regisztráció → megjön a megerősítő levél → link → belépés működik
- [ ] Elfelejtett jelszó → levél → új jelszó beállítása → belépés az újjal
- [ ] Fiók oldal: jelszóváltás és fióktörlés működik
- [ ] A levélben lévő link a VÉGLEGES domainre mutat (ha nem: `AUTH_URL` + Redeploy)
