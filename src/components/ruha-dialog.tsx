"use client";

import { useActionState, useEffect, useRef, useState, startTransition, type ReactNode } from "react";
import { addRuha, updateRuha, type RuhaFormState } from "@/lib/actions";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import KepKezelo, { type KepItem } from "@/components/kep-kezelo";
import FotoValaszto, { type StagedFile } from "@/components/foto-valaszto";

type Item = { id: string; nev: string };

export type RuhaForEdit = {
  id: string;
  nev: string | null;
  azonosito: string;
  allapot: string | null;
  statusz: string;
  megjegyzes: string | null;
  tajegysegId: string;
  tipusId: string;
  kepek: KepItem[];
};

type Props = {
  tajegysegek: Item[];
  tipusok: Item[];
  ruha?: RuhaForEdit;
  trigger: (open: () => void) => ReactNode;
};

const ALLAPOT_JAVASLATOK = ["Új", "Jó", "Használt", "Sérült", "Felújítandó"];

const STATUSZ_OPCIOK = [
  { value: "RAKTARON", label: "Raktáron" },
  { value: "KIADVA", label: "Kiadva" },
  { value: "SELEJTEZVE", label: "Selejtezve" },
];

export default function RuhaDialog({ tajegysegek, tipusok, ruha, trigger }: Props) {
  const isEdit = Boolean(ruha);
  const [open, setOpen] = useState(false);
  const action = isEdit
    ? updateRuha.bind(null, ruha!.id)
    : addRuha;
  const [state, formAction, isPending] = useActionState<RuhaFormState, FormData>(
    action,
    null
  );
  const formRef = useRef<HTMLFormElement>(null);
  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>([]);

  useEffect(() => {
    if (!state?.success) return;
    formRef.current?.reset();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [state]);

  function handleClose() {
    stagedFiles.forEach((f) => URL.revokeObjectURL(f.preview));
    setStagedFiles([]);
    setOpen(false);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    for (const { file } of stagedFiles) {
      fd.append("kepek", file);
    }
    startTransition(() => formAction(fd));
  }

  const noCategories = tajegysegek.length === 0 || tipusok.length === 0;

  // A base-ui Select a kiválasztott `value`-t (az ID-t) mutatná a triggeren,
  // ezért átadjuk az érték→címke párokat, hogy a nevet jelenítse meg.
  const tajegysegItems = tajegysegek.map((t) => ({ value: t.id, label: t.nev }));
  const tipusItems = tipusok.map((t) => ({ value: t.id, label: t.nev }));

  return (
    <>
      {trigger(() => setOpen(true))}

      <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); }}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {isEdit ? "Ruha módosítása" : "Új ruha hozzáadása"}
            </DialogTitle>
            <DialogDescription>
              {isEdit
                ? "Frissítsd a ruhadarab adatait."
                : "Rögzítsd az új ruhadarab adatait. Csak az azonosító, tájegység és típus kötelező."}
            </DialogDescription>
          </DialogHeader>

          {noCategories && !isEdit ? (
            <>
              <div className="py-3 text-sm text-amber-700 bg-amber-50 rounded-md px-3 border border-amber-200 dark:text-amber-200 dark:bg-amber-950/40 dark:border-amber-900">
                A ruha hozzáadásához előbb létre kell hozni legalább egy
                tájegységet és egy típust a Kategóriák oldalon.
              </div>
              <DialogFooter showCloseButton />
            </>
          ) : (
            <form ref={formRef} onSubmit={handleSubmit} className="grid gap-4 py-1">
              <div className="grid gap-1.5">
                <Label htmlFor="nev">Megnevezés</Label>
                <Input
                  id="nev"
                  name="nev"
                  placeholder="pl. Piros kalocsai pruszlik"
                  defaultValue={ruha?.nev ?? ""}
                />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="azonosito">Azonosító *</Label>
                <Input
                  id="azonosito"
                  name="azonosito"
                  placeholder="pl. KAL-001"
                  defaultValue={ruha?.azonosito ?? ""}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Egyedi kód — vonalkódhoz / QR-kódhoz
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label>Tájegység *</Label>
                  <Select
                    name="tajegysegId"
                    defaultValue={ruha?.tajegysegId}
                    items={tajegysegItems}
                    required
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Válassz..." />
                    </SelectTrigger>
                    <SelectContent>
                      {tajegysegek.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.nev}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-1.5">
                  <Label>Típus *</Label>
                  <Select
                    name="tipusId"
                    defaultValue={ruha?.tipusId}
                    items={tipusItems}
                    required
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Válassz..." />
                    </SelectTrigger>
                    <SelectContent>
                      {tipusok.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.nev}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="allapot">Állapot</Label>
                  <Input
                    id="allapot"
                    name="allapot"
                    list="allapot-javaslatok"
                    placeholder="pl. Új"
                    defaultValue={ruha?.allapot ?? ""}
                  />
                  <datalist id="allapot-javaslatok">
                    {ALLAPOT_JAVASLATOK.map((a) => (
                      <option key={a} value={a} />
                    ))}
                  </datalist>
                </div>

                {isEdit && (
                  <div className="grid gap-1.5">
                    <Label>Státusz</Label>
                    <Select
                      name="statusz"
                      defaultValue={ruha?.statusz ?? "RAKTARON"}
                      items={STATUSZ_OPCIOK}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSZ_OPCIOK.map((s) => (
                          <SelectItem key={s.value} value={s.value}>
                            {s.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="megjegyzes">Megjegyzés</Label>
                <Textarea
                  id="megjegyzes"
                  name="megjegyzes"
                  placeholder="Opcionális megjegyzés..."
                  rows={2}
                  defaultValue={ruha?.megjegyzes ?? ""}
                />
              </div>

              <div className="grid gap-1.5 border-t pt-3">
                <Label>Fotók</Label>
                {isEdit && ruha ? (
                  <KepKezelo ruhaId={ruha.id} kepek={ruha.kepek} />
                ) : (
                  <FotoValaszto
                    value={stagedFiles}
                    onChange={setStagedFiles}
                    disabled={isPending}
                  />
                )}
              </div>

              {state?.error && (
                <p className="text-sm text-destructive bg-destructive/8 rounded-md px-3 py-2 border border-destructive/20">
                  {state.error}
                </p>
              )}

              <DialogFooter showCloseButton>
                <Button type="submit" disabled={isPending}>
                  {isPending ? "Mentés..." : isEdit ? "Módosítások mentése" : "Ruha mentése"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
