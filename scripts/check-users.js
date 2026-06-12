// Egyszeri ellenőrző szkript: felhasználók megerősítési állapota (csak olvas).
// Futtatás: node scripts/check-users.js
require("dotenv").config?.() ?? null;
const fs = require("fs");
const path = require("path");

// .env kézi beolvasása (a sima node nem tölti be automatikusan)
const envPath = path.join(__dirname, "..", ".env");
for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z_]+)="?([^"]*)"?$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}

const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();

(async () => {
  const users = await p.user.findMany({
    select: { email: true, role: true, emailVerified: true },
  });
  for (const u of users) {
    console.log(
      `${u.email} | ${u.role} | emailVerified: ${u.emailVerified ? u.emailVerified.toISOString() : "NULL ⚠"}`
    );
  }
  console.log("authToken sorok:", await p.authToken.count());
  await p.$disconnect();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
