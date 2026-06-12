// Megosztott konstans a bejelentkezési folyamathoz. SZÁNDÉKOSAN nem "use server"
// modul: egy "use server" fájl csak async függvényeket exportálhatna, ezt a
// sentinel értéket viszont a kliens (login-form) és a szerver action is használja.

/** Jelzés a login-formnak, hogy a fiók létezik, a jelszó jó, de az e-mail nincs megerősítve. */
export const EMAIL_NEM_MEGEROSITETT = "EMAIL_NOT_VERIFIED";
