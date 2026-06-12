"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPassword, type AccountFormState } from "@/lib/account-actions";

export default function ResetPasswordForm({ token }: { token: string }) {
  const action = resetPassword.bind(null, token);
  const [state, formAction, isPending] = useActionState<AccountFormState, FormData>(action, null);

  // Sikeres csere után csak a megerősítést és a belépés gombot mutatjuk.
  if (state?.success) {
    return (
      <Card className="w-full max-w-sm shadow-lg border-0 ring-1 ring-black/5 dark:ring-white/10">
        <CardHeader className="space-y-1 pb-2">
          <CardTitle className="text-xl">Kész</CardTitle>
          <CardDescription>{state.success}</CardDescription>
        </CardHeader>
        <CardFooter className="pb-5">
          <Link href="/" className="w-full">
            <Button className="w-full">Bejelentkezés</Button>
          </Link>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-sm shadow-lg border-0 ring-1 ring-black/5">
      <form action={formAction}>
        <CardHeader className="space-y-1 pb-4">
          <CardTitle className="text-xl">Új jelszó beállítása</CardTitle>
          <CardDescription>Adj meg egy új jelszót a fiókodhoz.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="password">Új jelszó</Label>
            <Input id="password" name="password" type="password" required minLength={8} />
            <p className="text-xs text-muted-foreground">Legalább 8 karakter</p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="confirmPassword">Új jelszó megerősítése</Label>
            <Input id="confirmPassword" name="confirmPassword" type="password" required minLength={8} />
          </div>
          {state?.error && (
            <p className="text-sm text-destructive bg-destructive/8 rounded-md px-3 py-2 border border-destructive/20">
              {state.error}
            </p>
          )}
        </CardContent>
        <CardFooter className="pb-5">
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Mentés..." : "Jelszó megváltoztatása"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
