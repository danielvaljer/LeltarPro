import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const TAJEGYSEGEK = [
  "Kalocsai",
  "Matyó",
  "Széki",
  "Rábaközi",
  "Palóc",
  "Sárközi",
  "Bukovinai székely",
  "Mezőségi",
];

const TIPUSOK = [
  "Párta",
  "Pruszlik",
  "Bőgatya",
  "Melles",
  "Kötény",
  "Szoknya",
  "Ing",
  "Mellény",
  "Blúz",
  "Csizma",
  "Kalap",
  "Kendő",
];

async function main() {
  // Admin felhasználó
  const hashedPassword = await bcrypt.hash("admin123", 10);
  const user = await prisma.user.upsert({
    where: { email: "admin@leltar.hu" },
    update: {},
    create: {
      email: "admin@leltar.hu",
      name: "Rendszergazda",
      password: hashedPassword,
      role: "ADMIN",
    },
  });
  console.log("✓ Admin user:", user.email);

  // Tájegységek
  for (const nev of TAJEGYSEGEK) {
    await prisma.tajegyseg.upsert({
      where: { nev },
      update: {},
      create: { nev },
    });
  }
  console.log(`✓ ${TAJEGYSEGEK.length} tájegység feltöltve`);

  // Típusok
  for (const nev of TIPUSOK) {
    await prisma.tipus.upsert({
      where: { nev },
      update: {},
      create: { nev },
    });
  }
  console.log(`✓ ${TIPUSOK.length} típus feltöltve`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
    console.log("\nSeed kész!");
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
