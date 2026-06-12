"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";

type Props = {
  action: (prevState: string | null, formData: FormData) => Promise<string | null>;
  placeholder: string;
};

export default function AddKategoriaForm({ action, placeholder }: Props) {
  const [error, formAction, isPending] = useActionState(action, null);
  const formRef = useRef<HTMLFormElement>(null);
  const wasPending = useRef(false);

  // Sikeres mentés után (pending → kész, hiba nélkül) ürítjük az űrlapot.
  useEffect(() => {
    if (wasPending.current && !isPending && error === null) {
      formRef.current?.reset();
    }
    wasPending.current = isPending;
  }, [isPending, error]);

  return (
    <form ref={formRef} action={formAction} className="flex gap-2">
      <div className="flex-1 grid gap-1">
        <Label htmlFor={`nev-${placeholder}`} className="sr-only">
          {placeholder}
        </Label>
        <Input
          id={`nev-${placeholder}`}
          name="nev"
          placeholder={placeholder}
          required
        />
        {error && (
          <p className="text-xs text-destructive px-1">{error}</p>
        )}
      </div>
      <Button type="submit" size="sm" disabled={isPending} className="shrink-0 self-start">
        <Plus className="h-4 w-4 mr-1" />
        {isPending ? "..." : "Hozzáad"}
      </Button>
    </form>
  );
}
