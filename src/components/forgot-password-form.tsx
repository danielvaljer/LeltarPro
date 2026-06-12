"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset, type AccountFormState } from "@/lib/account-actions";

export default function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState<AccountFormState, FormData>(
    requestPasswordReset,
    null
  );

  return (
    <Card className="w-full max-w-sm shadow-lg border-0 ring-1 ring-black/5 dark:ring-white/10">
      <form action={formAction}>
        <CardHeader className="space-y-1 pb-4">
          <CardTitle className="text-xl">Elfelejtett jelszó</CardTitle>
          <CardDescription>
            Add meg az e-mail címed, és küldünk egy linket az új jelszó beállításához.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="email">E-mail cím</Label>
            <Input id="email" name="email" type="email" placeholder="minta@egyesulet.hu" required />
          </div>
          {state?.error && (
            <p className="text-sm text-destructive bg-destructive/8 rounded-md px-3 py-2 border border-destructive/20">
              {state.error}
            </p>
          )}
          {state?.success && (
            <p className="text-sm text-emerald-700 bg-emerald-50 rounded-md px-3 py-2 border border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/40 dark:border-emerald-900">
              {state.success}
            </p>
          )}
        </CardContent>
        <CardFooter className="flex flex-col gap-3 pb-5">
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Küldés..." : "Visszaállító link kérése"}
          </Button>
          <p className="text-sm text-center text-muted-foreground">
            <Link href="/" className="text-primary hover:underline font-medium">
              Vissza a bejelentkezéshez
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
