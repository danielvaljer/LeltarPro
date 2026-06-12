"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { registerUser } from "@/lib/auth-actions";
import AuthShell from "@/components/auth-shell";

export default function RegisterForm() {
  const [error, formAction, isPending] = useActionState(registerUser, null);

  return (
    <AuthShell>
      <Card className="w-full max-w-sm shadow-lg border-0 ring-1 ring-black/5 dark:ring-white/10">
        <form action={formAction}>
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl">Regisztráció</CardTitle>
            <CardDescription>Hozz létre vendég fiókot a leltár megtekintéséhez</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="name">Teljes név</Label>
              <Input id="name" name="name" placeholder="Minta Péter" required />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="email">E-mail cím</Label>
              <Input id="email" name="email" type="email" placeholder="minta@egyesulet.hu" required />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="password">Jelszó</Label>
              <Input id="password" name="password" type="password" required minLength={8} />
              <p className="text-xs text-muted-foreground">Legalább 8 karakter</p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="confirmPassword">Jelszó megerősítése</Label>
              <Input id="confirmPassword" name="confirmPassword" type="password" required minLength={8} />
            </div>
            {error && (
              <p className="text-sm text-destructive bg-destructive/8 rounded-md px-3 py-2 border border-destructive/20">
                {error}
              </p>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-3 pb-5">
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Regisztráció..." : "Fiók létrehozása"}
            </Button>
            <p className="text-sm text-center text-muted-foreground">
              Már van fiókod?{" "}
              <Link href="/" className="text-primary hover:underline font-medium">
                Bejelentkezés
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </AuthShell>
  );
}
