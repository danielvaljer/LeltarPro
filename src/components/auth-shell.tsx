import { ShirtIcon } from "lucide-react";

/** Központosított, logós keret a hitelesítési oldalakhoz (login, regisztráció,
 *  jelszó-visszaállítás, e-mail megerősítés). A színek témakövetők: sötét
 *  módban is helyes hátteret és szöveget adnak. */
export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-amber-50 via-stone-50 to-orange-50 dark:from-stone-950 dark:via-stone-900 dark:to-stone-950">
      <div className="flex flex-col items-center gap-2 mb-7">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
          <ShirtIcon className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Népviselet Leltár</h1>
        <p className="text-sm text-muted-foreground">Ruhatár nyilvántartó rendszer</p>
      </div>
      {children}
    </div>
  );
}
