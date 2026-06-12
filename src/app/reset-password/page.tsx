import Link from "next/link";
import { XCircle } from "lucide-react";
import AuthShell from "@/components/auth-shell";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import ResetPasswordForm from "@/components/reset-password-form";
import { peekAuthToken } from "@/lib/tokens";

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const ervenyes = token ? await peekAuthToken(token, "PASSWORD_RESET") : null;

  return (
    <AuthShell>
      {ervenyes && token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <Card className="w-full max-w-sm shadow-lg border-0 ring-1 ring-black/5 dark:ring-white/10">
          <CardHeader className="items-center text-center space-y-2 pb-2">
            <div className="flex justify-center">
              <XCircle className="h-12 w-12 text-destructive" />
            </div>
            <CardTitle className="text-xl">Érvénytelen vagy lejárt link</CardTitle>
            <CardDescription>
              Ez a jelszó-visszaállító link már nem érvényes. Kérj egy újat.
            </CardDescription>
          </CardHeader>
          <CardFooter className="pb-5">
            <Link href="/forgot-password" className={buttonVariants({ className: "w-full" })}>
              Új link kérése
            </Link>
          </CardFooter>
        </Card>
      )}
    </AuthShell>
  );
}
