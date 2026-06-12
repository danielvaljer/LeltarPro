"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authenticate } from "@/lib/actions";
import { EMAIL_NEM_MEGEROSITETT } from "@/lib/auth-constants";
import { resendVerification, type AccountFormState } from "@/lib/account-actions";
import AuthShell from "@/components/auth-shell";

type Props = {
  showRegisteredMessage?: boolean;
  showVerifyMessage?: boolean;
  showDeletedMessage?: boolean;
};

export default function LoginForm({
  showRegisteredMessage,
  showVerifyMessage,
  showDeletedMessage,
}: Props) {
  const [error, formAction, isPending] = useActionState(authenticate, null);
  const [resendState, resendAction, resendPending] = useActionState<AccountFormState, FormData>(
    resendVerification,
    null
  );
  const [email, setEmail] = useState("");

  const nemMegerositett = error === EMAIL_NEM_MEGEROSITETT;

  return (
    <AuthShell>
      <Card className="w-full max-w-sm shadow-lg border-0 ring-1 ring-black/5 dark:ring-white/10">
        <form action={formAction}>
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl">Bejelentkezés</CardTitle>
            <CardDescription>Add meg az adataidat a belépéshez</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="email">E-mail cím</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="minta@egyesulet.hu"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Jelszó</Label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-muted-foreground hover:text-primary hover:underline"
                >
                  Elfelejtetted?
                </Link>
              </div>
              <Input id="password" name="password" type="password" required />
            </div>

            {/* Meg nem erősített e-mail: beszédes üzenet + újraküldés gomb */}
            {nemMegerositett ? (
              <div className="text-sm bg-amber-50 rounded-md px-3 py-2.5 border border-amber-200 text-amber-800 dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-200 space-y-2">
                <p>
                  Ez az e-mail cím még nincs megerősítve. Nézd meg a postaládád (és a spam mappát) a
                  megerősítő linkért.
                </p>
                {resendState?.success ? (
                  <p className="text-emerald-700 dark:text-emerald-300">{resendState.success}</p>
                ) : (
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    disabled={resendPending}
                    formAction={resendAction}
                  >
                    {resendPending ? "Küldés..." : "Megerősítő e-mail újraküldése"}
                  </Button>
                )}
              </div>
            ) : (
              error && (
                <p className="text-sm text-destructive bg-destructive/8 rounded-md px-3 py-2 border border-destructive/20">
                  {error}
                </p>
              )
            )}

            {showRegisteredMessage && !error && (
              <p className="text-sm text-emerald-700 bg-emerald-50 rounded-md px-3 py-2 border border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/40 dark:border-emerald-900">
                Sikeres regisztráció. Most már bejelentkezhetsz.
              </p>
            )}
            {showVerifyMessage && !error && (
              <p className="text-sm text-emerald-700 bg-emerald-50 rounded-md px-3 py-2 border border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/40 dark:border-emerald-900">
                Elküldtünk egy megerősítő e-mailt. Kattints a benne lévő linkre, majd jelentkezz be.
              </p>
            )}
            {showDeletedMessage && !error && (
              <p className="text-sm text-muted-foreground bg-muted rounded-md px-3 py-2 border">
                A fiókodat töröltük.
              </p>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-3 pb-5">
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Belépés..." : "Belépés"}
            </Button>
            <p className="text-sm text-center text-muted-foreground">
              Még nincs fiókod?{" "}
              <Link href="/register" className="text-primary hover:underline font-medium">
                Regisztráció
              </Link>
            </p>
            <p className="text-xs text-center text-muted-foreground">
              Hozzáféréshez keresd az adminisztrátort.
            </p>
          </CardFooter>
        </form>
      </Card>
    </AuthShell>
  );
}
