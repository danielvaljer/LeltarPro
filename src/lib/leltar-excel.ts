import "server-only";
import ExcelJS from "exceljs";

/**
 * Közös Excel-építő az exporthoz (/api/export) és a teljes mentéshez (/api/backup).
 */

export const STATUSZ_LABEL: Record<string, string> = {
  RAKTARON: "Raktáron",
  KIADVA: "Kiadva",
  SELEJTEZVE: "Selejtezve",
};

export function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}.${m}.${day}`;
}

export function formatDateTime(d: Date): string {
  const h = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${formatDate(d)} ${h}:${min}`;
}

export type LeltarExcelSor = {
  azonosito: string;
  nev: string;
  tajegyseg: string;
  tipus: string;
  allapot: string;
  statusz: string;
  kiadvaNeki: string;
  megjegyzes: string;
  kepekSzama: number;
  rogzitve: Date;
};

export function buildLeltarWorkbook(sorok: LeltarExcelSor[]): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Népviselet Leltár";
  workbook.created = new Date();
  const sheet = workbook.addWorksheet("Leltár", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = [
    { header: "Azonosító", key: "azonosito", width: 16 },
    { header: "Megnevezés", key: "nev", width: 30 },
    { header: "Tájegység", key: "tajegyseg", width: 18 },
    { header: "Típus", key: "tipus", width: 18 },
    { header: "Állapot", key: "allapot", width: 14 },
    { header: "Státusz", key: "statusz", width: 14 },
    { header: "Kiadva neki", key: "kiadvaNeki", width: 22 },
    { header: "Megjegyzés", key: "megjegyzes", width: 36 },
    { header: "Képek", key: "kepekSzama", width: 8 },
    { header: "Rögzítve", key: "rogzitve", width: 14 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF8A4B2F" }, // meleg terrakotta
  };
  headerRow.alignment = { vertical: "middle" };
  headerRow.height = 20;

  for (const s of sorok) {
    sheet.addRow({ ...s, rogzitve: formatDate(s.rogzitve) });
  }

  sheet.autoFilter = { from: "A1", to: "J1" };

  return workbook;
}

/**
 * CSV-építő magyar Excelhez: pontosvessző elválasztó + UTF-8 BOM,
 * így dupla kattintásra helyes ékezetekkel és oszlopokkal nyílik meg.
 */
function csvCella(v: unknown): string {
  if (v === null || v === undefined) return "";
  const s = v instanceof Date ? formatDateTime(v) : String(v);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildCsv(fejlec: string[], sorok: unknown[][]): string {
  const tartalom = [fejlec, ...sorok]
    .map((sor) => sor.map(csvCella).join(";"))
    .join("\r\n");
  return "\uFEFF" + tartalom;
}
