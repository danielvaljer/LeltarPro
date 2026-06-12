import "server-only";
import { Resend } from "resend";

/**
 * E-mail küldés Resend-en keresztül (megerősítő + jelszó-visszaállító linkek).
 *
 * Konfiguráció (.env):
 *   RESEND_API_KEY  — a Resend API kulcs (kötelező az éles küldéshez)
 *   EMAIL_FROM      — feladó, pl. "Népviselet Leltár <noreply@sajatdomain.hu>"
 *                     (alapértelmezés: a Resend teszt-feladója)
 *   AUTH_URL        — az alkalmazás alap-URL-je a linkekhez
 *
 * Ha nincs RESEND_API_KEY, NEM küld e-mailt, hanem a linket a szerver-konzolra
 * írja — így fejlesztéskor kulcs nélkül is végigjátszható a folyamat.
 */

const apiKey = process.env.RESEND_API_KEY;
const FROM = process.env.EMAIL_FROM ?? "Népviselet Leltár <onboarding@resend.dev>";

let cached: Resend | null = null;
function client(): Resend | null {
  if (!apiKey) return null;
  if (!cached) cached = new Resend(apiKey);
  return cached;
}

export function getBaseUrl(): string {
  return (process.env.AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

async function send(to: string, subject: string, html: string, text: string) {
  const resend = client();
  if (!resend) {
    // Fejlesztői tartalék: nincs API kulcs → a link a konzolra kerül.
    console.warn(
      `\n[email] RESEND_API_KEY hiányzik — e-mail NEM lett elküldve.\n` +
        `  Címzett: ${to}\n  Tárgy: ${subject}\n  Szöveg:\n${text}\n`
    );
    return { skipped: true as const };
  }
  const { error } = await resend.emails.send({ from: FROM, to, subject, html, text });
  if (error) {
    console.error("[email] Resend hiba:", error);
    throw new Error("Az e-mail elküldése nem sikerült.");
  }
  return { skipped: false as const };
}

function layout(cim: string, bevezeto: string, gombSzoveg: string, url: string, lab: string) {
  return `<!doctype html><html lang="hu"><body style="margin:0;background:#f5f0e8;font-family:Segoe UI,Arial,sans-serif;color:#3a322a;">
    <div style="max-width:480px;margin:0 auto;padding:32px 24px;">
      <div style="background:#ffffff;border-radius:14px;padding:28px;border:1px solid #e7ddd0;">
        <h1 style="margin:0 0 12px;font-size:20px;color:#8a4b2b;">${cim}</h1>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.6;">${bevezeto}</p>
        <a href="${url}" style="display:inline-block;background:#8a4b2b;color:#fff;text-decoration:none;padding:11px 20px;border-radius:9px;font-size:14px;font-weight:600;">${gombSzoveg}</a>
        <p style="margin:20px 0 0;font-size:12px;color:#8a7d6d;line-height:1.6;">${lab}</p>
        <p style="margin:12px 0 0;font-size:11px;color:#a99c8a;word-break:break-all;">Ha a gomb nem működik, másold be ezt a böngészőbe:<br>${url}</p>
      </div>
      <p style="text-align:center;margin:16px 0 0;font-size:11px;color:#a99c8a;">Népviselet Leltár</p>
    </div>
  </body></html>`;
}

export async function sendVerificationEmail(email: string, name: string | null, url: string) {
  const cim = "Erősítsd meg az e-mail címed";
  const koszon = name ? `Szia ${name}!` : "Szia!";
  const html = layout(
    cim,
    `${koszon} Köszönjük a regisztrációt. A fiók aktiválásához erősítsd meg az e-mail címed az alábbi gombbal.`,
    "E-mail cím megerősítése",
    url,
    "A link 24 órán át érvényes. Ha nem te regisztráltál, hagyd figyelmen kívül ezt a levelet."
  );
  const text = `${koszon}\n\nErősítsd meg az e-mail címed ezzel a linkkel (24 órán át érvényes):\n${url}\n\nHa nem te regisztráltál, hagyd figyelmen kívül ezt a levelet.`;
  return send(email, "Erősítsd meg az e-mail címed – Népviselet Leltár", html, text);
}

export async function sendPasswordResetEmail(email: string, url: string) {
  const html = layout(
    "Jelszó visszaállítása",
    "Jelszó-visszaállítást kértél. Kattints az alábbi gombra egy új jelszó beállításához.",
    "Új jelszó beállítása",
    url,
    "A link 1 órán át érvényes. Ha nem te kérted, hagyd figyelmen kívül ezt a levelet – a jelszavad változatlan marad."
  );
  const text = `Jelszó-visszaállítást kértél.\n\nÁllíts be új jelszót ezzel a linkkel (1 órán át érvényes):\n${url}\n\nHa nem te kérted, hagyd figyelmen kívül ezt a levelet.`;
  return send(email, "Jelszó visszaállítása – Népviselet Leltár", html, text);
}
