import Link from "next/link";
import { CheckCircle2, XCircle, MailCheck } from "lucide-react";
import AuthShell from "@/components/auth-shell";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { verifyEmailToken } from "@/lib/account-actions";

export const dynamic = "force-dynamic";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const eredmeny = token ? await verifyEmailToken(token) : "invalid";

  const nezet = {
    ok: {
      icon: <CheckCircle2 className="h-12 w-12 text-emerald-600" />,
      cim: "Sikeres megerősítés",
      leiras: "Az e-mail címed megerősítettük. Most már bejelentkezhetsz.",
    },
    already: {
      icon: <MailCheck className="h-12 w-12 text-emerald-600" />,
      cim: "Már megerősítve",
      leiras: "Ez az e-mail cím már korábban meg lett erősítve. Jelentkezz be nyugodtan.",
    },
    invalid: {
      icon: <XCircle className="h-12 w-12 text-destructive" />,
      cim: "Érvénytelen vagy lejárt link",
      leiras:
        "A megerősítő link érvénytelen vagy lejárt. Jelentkezz be, és a bejelentkező oldalon kérheted a megerősítő levél újraküldését.",
    },
  }[eredmeny];

  return (
    <AuthShell>
      <Card className="w-full max-w-sm shadow-lg border-0 ring-1 ring-black/5 dark:ring-white/10">
        <CardHeader className="items-center text-center space-y-2 pb-2">
          <div className="flex justify-center">{nezet.icon}</div>
          <CardTitle className="text-xl">{nezet.cim}</CardTitle>
          <CardDescription>{nezet.leiras}</CardDescription>
        </CardHeader>
        <CardContent />
        <CardFooter className="pb-5">
          <Link href="/" className={buttonVariants({ className: "w-full" })}>
            Tovább a bejelentkezéshez
          </Link>
        </CardFooter>
      </Card>
    </AuthShell>
  );
}
