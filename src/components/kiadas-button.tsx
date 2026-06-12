"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { kiadasRuha, type KolcsonzesFormState } from "@/lib/kolcsonzes-actions";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { LogOut } from "lucide-react";

type Props = {
  ruhaId: string;
  ruhaLabel: string;
  szemelyek: { id: string; nev: string }[];
  compact?: boolean;
};

export default function KiadasButton({ ruhaId, ruhaLabel, szemelyek, compact }: Props) {
  const [open, setOpen] = useState(false);
  const action = kiadasRuha.bind(null, ruhaId);
  const [state, formAction, isPending] = useActionState<KolcsonzesFormState, FormData>(
    action,
    null
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) {
      formRef.current?.reset();
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(false);
    }
  }, [state]);

  if (szemelyek.length === 0) return null;

  return (
    <>
      {compact ? (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setOpen(true)}
          title="Kiadás"
          className="text-muted-foreground hover:text-blue-600 dark:hover:text-blue-400"
        >
          <LogOut className="h-4 w-4" />
        </Button>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setOpen(true)}
          className="text-muted-foreground hover:text-blue-600 dark:hover:text-blue-400"
        >
          <LogOut className="h-4 w-4 mr-1" /> Kiadás
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Ruha kiadása</DialogTitle>
            <DialogDescription>
              <span className="font-medium">{ruhaLabel}</span> — válaszd ki, kinek adod ki.
            </DialogDescription>
          </DialogHeader>
          <form ref={formRef} action={formAction} className="grid gap-3 py-1">
            <div className="grid gap-1.5">
              <Label htmlFor="szemelyId">Kinek? *</Label>
              <select
                id="szemelyId"
                name="szemelyId"
                required
                defaultValue=""
                className="h-9 w-full rounded-lg border border-input bg-popover text-popover-foreground pl-2.5 pr-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring/50 focus:border-ring cursor-pointer"
              >
                <option value="" disabled>
                  Válassz személyt...
                </option>
                {szemelyek.map((sz) => (
                  <option key={sz.id} value={sz.id}>
                    {sz.nev}
                  </option>
                ))}
              </select>
            </div>
            {state?.error && (
              <p className="text-sm text-destructive bg-destructive/8 rounded-md px-3 py-2 border border-destructive/20">
                {state.error}
              </p>
            )}
            <DialogFooter>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Kiadás..." : "Kiadás megerősítése"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
