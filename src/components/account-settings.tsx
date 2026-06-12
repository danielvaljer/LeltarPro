"use client";

import { useActionState, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { changePassword, deleteAccount, type AccountFormState } from "@/lib/account-actions";
import { Trash2 } from "lucide-react";

type Props = {
  name: string | null;
  email: string;
  isAdmin: boolean;
};

export default function AccountSettings({ name, email, isAdmin }: Props) {
  const [pwState, pwAction, pwPending] = useActionState<AccountFormState, FormData>(
    changePassword,
    null
  );
  const [delState, delAction, delPending] = useActionState<AccountFormState, FormData>(
    deleteAccount,
    null
  );
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* Fiók adatai */}
      <Card>
        <CardHeader>
          <CardTitle>Fiók adatai</CardTitle>
          <CardDescription>A bejelentkezett felhasználó adatai.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-muted-foreground">Név</span>
            <span className="font-medium">{name ?? "—"}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-muted-foreground">E-mail</span>
            <span className="font-medium break-all">{email}</span>
          </div>
          <div className="flex justify-between gap-3 items-center">
            <span className="text-muted-foreground">Szerepkör</span>
            <Badge variant={isAdmin ? "default" : "secondary"}>
              {isAdmin ? "Adminisztrátor" : "Vendég"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Jelszó módosítása */}
      <Card>
        <form action={pwAction}>
          <CardHeader>
            <CardTitle>Jelszó módosítása</CardTitle>
            <CardDescription>Add meg a jelenlegi jelszavad, majd az újat.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 max-w-sm">
            <div className="grid gap-1.5">
              <Label htmlFor="currentPassword">Jelenlegi jelszó</Label>
              <Input id="currentPassword" name="currentPassword" type="password" required />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="newPassword">Új jelszó</Label>
              <Input id="newPassword" name="newPassword" type="password" required minLength={8} />
              <p className="text-xs text-muted-foreground">Legalább 8 karakter</p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="confirmPassword">Új jelszó megerősítése</Label>
              <Input id="confirmPassword" name="confirmPassword" type="password" required minLength={8} />
            </div>
            {pwState?.error && (
              <p className="text-sm text-destructive bg-destructive/8 rounded-md px-3 py-2 border border-destructive/20">
                {pwState.error}
              </p>
            )}
            {pwState?.success && (
              <p className="text-sm text-emerald-700 bg-emerald-50 rounded-md px-3 py-2 border border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/40 dark:border-emerald-900">
                {pwState.success}
              </p>
            )}
            <div>
              <Button type="submit" disabled={pwPending}>
                {pwPending ? "Mentés..." : "Jelszó módosítása"}
              </Button>
            </div>
          </CardContent>
        </form>
      </Card>

      {/* Veszélyes zóna: fiók törlése */}
      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="text-destructive">Fiók törlése</CardTitle>
          <CardDescription>
            A fiók végleges törlése. Ez a művelet nem vonható vissza — a hozzáférésed megszűnik.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {delState?.error && (
            <p className="text-sm text-destructive bg-destructive/8 rounded-md px-3 py-2 border border-destructive/20 mb-3">
              {delState.error}
            </p>
          )}
          <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
            <Trash2 className="h-4 w-4 mr-1.5" />
            Fiók törlése
          </Button>
        </CardContent>
      </Card>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Biztosan törlöd a fiókod?</DialogTitle>
            <DialogDescription>
              A megerősítéshez add meg a jelszavad. A törlés után kijelentkezünk, és a fiók nem
              állítható vissza.
            </DialogDescription>
          </DialogHeader>
          <form action={delAction} className="grid gap-3 py-1">
            <div className="grid gap-1.5">
              <Label htmlFor="password">Jelszó</Label>
              <Input id="password" name="password" type="password" required autoComplete="current-password" />
            </div>
            {delState?.error && (
              <p className="text-sm text-destructive bg-destructive/8 rounded-md px-3 py-2 border border-destructive/20">
                {delState.error}
              </p>
            )}
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)}>
                Mégse
              </Button>
              <Button type="submit" variant="destructive" disabled={delPending}>
                {delPending ? "Törlés..." : "Végleges törlés"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
