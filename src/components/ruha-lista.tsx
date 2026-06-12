"use client";

import { useState, useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import RuhaRowActions, { type AktívKolcsonzes } from "@/components/ruha-row-actions";
import type { RuhaForEdit } from "@/components/ruha-dialog";
import { bulkDeleteRuhak, bulkKiadasRuhak } from "@/lib/bulk-actions";
import FotoNezo from "@/components/foto-nezo";
import { LogOut, Trash2, ChevronLeft, ChevronRight, ImageOff } from "lucide-react";

const STATUSZ_LABEL: Record<string, string> = {
  RAKTARON: "Raktáron",
  KIADVA: "Kiadva",
  SELEJTEZVE: "Selejtezve",
};

const STATUSZ_VARIANT: Record<string, "default" | "destructive" | "secondary"> = {
  RAKTARON: "default",
  KIADVA: "destructive",
  SELEJTEZVE: "secondary",
};

export type RuhaListaItem = {
  id: string;
  nev: string | null;
  azonosito: string;
  allapot: string | null;
  statusz: string;
  kepUrls: string[];
  tajegyseg: { id: string; nev: string };
  tipus: { id: string; nev: string };
  forEdit: RuhaForEdit;
  aktívKolcsonzes: AktívKolcsonzes;
};

type Props = {
  ruhak: RuhaListaItem[];
  tajegysegek: { id: string; nev: string }[];
  tipusok: { id: string; nev: string }[];
  szemelyek: { id: string; nev: string }[];
  isAdmin: boolean;
  total: number;
  page: number;
  pageSize: number;
};

function Thumbnail({
  url,
  onClick,
}: {
  url?: string | null;
  onClick?: () => void;
}) {
  if (!url) {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border bg-muted text-muted-foreground">
        <ImageOff className="h-4 w-4" />
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md border bg-muted cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      title="Fotók megtekintése"
    >
      <Image src={url} alt="Ruha" fill sizes="44px" className="object-cover" />
    </button>
  );
}

export default function RuhaLista({
  ruhak,
  tajegysegek,
  tipusok,
  szemelyek,
  isAdmin,
  total,
  page,
  pageSize,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkKiadasOpen, setBulkKiadasOpen] = useState(false);
  const [bulkSzemelyId, setBulkSzemelyId] = useState("");
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [lightboxUrls, setLightboxUrls] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const [isPendingDelete, startDeleteTransition] = useTransition();
  const [isPendingKiadas, startKiadasTransition] = useTransition();

  const totalPages = Math.ceil(total / pageSize);
  const allSelected = ruhak.length > 0 && selectedIds.size === ruhak.length;

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(ruhak.map((r) => r.id)));
    }
  }

  function goToPage(p: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", p.toString());
    router.push(`${pathname}?${params.toString()}`);
  }

  function handleBulkDelete() {
    setBulkError(null);
    startDeleteTransition(async () => {
      const result = await bulkDeleteRuhak(Array.from(selectedIds));
      if (result.error) {
        setBulkError(result.error);
      } else {
        setSelectedIds(new Set());
        setBulkDeleteOpen(false);
      }
    });
  }

  function handleBulkKiadas() {
    if (!bulkSzemelyId) {
      setBulkError("Válassz egy személyt.");
      return;
    }
    setBulkError(null);
    startKiadasTransition(async () => {
      const result = await bulkKiadasRuhak(Array.from(selectedIds), bulkSzemelyId);
      if (result.error) {
        setBulkError(result.error);
      } else {
        setSelectedIds(new Set());
        setBulkKiadasOpen(false);
        setBulkSzemelyId("");
      }
    });
  }

  const raktaronSelected = ruhak.filter(
    (r) => selectedIds.has(r.id) && r.statusz === "RAKTARON"
  ).length;

  return (
    <div className="space-y-3">
      {/* Tömeges műveletek sáv */}
      {isAdmin && selectedIds.size > 0 && (
        <div className="flex items-center gap-3 rounded-lg border bg-muted/50 px-4 py-2.5">
          <span className="text-sm font-medium">{selectedIds.size} kijelölve</span>
          <div className="flex gap-2 ml-auto flex-wrap">
            {raktaronSelected > 0 && szemelyek.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setBulkError(null);
                  setBulkKiadasOpen(true);
                }}
                className="text-blue-600 border-blue-200 hover:bg-blue-50 dark:text-blue-400 dark:border-blue-900 dark:hover:bg-blue-950/40"
              >
                <LogOut className="h-3.5 w-3.5 mr-1" />
                Kiadás ({raktaronSelected})
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setBulkError(null);
                setBulkDeleteOpen(true);
              }}
              className="text-destructive border-destructive/30 hover:bg-destructive/5"
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" />
              Törlés
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedIds(new Set())}
              className="text-muted-foreground"
            >
              Kijelölés törlése
            </Button>
          </div>
        </div>
      )}

      {/* Mobil nézet: kártyák */}
      <div className="grid gap-3 md:hidden">
        {ruhak.map((ruha) => (
          <div key={ruha.id} className="rounded-lg border bg-card p-3 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
                {isAdmin && (
                  <input
                    type="checkbox"
                    checked={selectedIds.has(ruha.id)}
                    onChange={() => toggleSelect(ruha.id)}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300 cursor-pointer accent-primary"
                  />
                )}
                <Thumbnail
                    url={ruha.kepUrls[0]}
                    onClick={ruha.kepUrls.length > 0 ? () => { setLightboxUrls(ruha.kepUrls); setLightboxIndex(0); } : undefined}
                  />
                <div className="min-w-0">
                  <p className="font-medium truncate">
                    {ruha.nev?.trim() || (
                      <span className="text-muted-foreground italic">Névtelen tétel</span>
                    )}
                  </p>
                  <p className="font-mono text-xs text-muted-foreground">{ruha.azonosito}</p>
                </div>
              </div>
              <Badge variant={STATUSZ_VARIANT[ruha.statusz] ?? "secondary"}>
                {STATUSZ_LABEL[ruha.statusz] ?? ruha.statusz}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
              <Badge variant="outline">{ruha.tajegyseg.nev}</Badge>
              <Badge variant="outline">{ruha.tipus.nev}</Badge>
              {ruha.allapot && <Badge variant="outline">{ruha.allapot}</Badge>}
              {ruha.aktívKolcsonzes && (
                <span className="text-xs text-muted-foreground">
                  Náluk:{" "}
                  <span className="font-medium text-foreground">
                    {ruha.aktívKolcsonzes.szemely.nev}
                  </span>
                </span>
              )}
            </div>
            {isAdmin && (
              <div className="pt-1 border-t -mx-3 px-3">
                <RuhaRowActions
                  ruha={ruha.forEdit}
                  tajegysegek={tajegysegek}
                  tipusok={tipusok}
                  szemelyek={szemelyek}
                  aktívKolcsonzes={ruha.aktívKolcsonzes}
                  compact
                />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Asztali nézet: táblázat */}
      <div className="hidden md:block rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {isAdmin && (
                <TableHead className="w-[40px]">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="h-4 w-4 rounded border-gray-300 cursor-pointer accent-primary"
                  />
                </TableHead>
              )}
              <TableHead className="w-[56px]"></TableHead>
              <TableHead className="w-[130px]">Azonosító</TableHead>
              <TableHead>Megnevezés</TableHead>
              <TableHead>Tájegység</TableHead>
              <TableHead>Típus</TableHead>
              <TableHead>Állapot</TableHead>
              <TableHead>Státusz</TableHead>
              {isAdmin && <TableHead className="text-right">Műveletek</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {ruhak.map((ruha) => (
              <TableRow
                key={ruha.id}
                data-state={selectedIds.has(ruha.id) ? "selected" : undefined}
              >
                {isAdmin && (
                  <TableCell>
                    <input
                      type="checkbox"
                      checked={selectedIds.has(ruha.id)}
                      onChange={() => toggleSelect(ruha.id)}
                      className="h-4 w-4 rounded border-gray-300 cursor-pointer accent-primary"
                    />
                  </TableCell>
                )}
                <TableCell>
                  <Thumbnail
                    url={ruha.kepUrls[0]}
                    onClick={ruha.kepUrls.length > 0 ? () => { setLightboxUrls(ruha.kepUrls); setLightboxIndex(0); } : undefined}
                  />
                </TableCell>
                <TableCell className="font-mono text-xs">{ruha.azonosito}</TableCell>
                <TableCell className="font-medium">
                  {ruha.nev?.trim() || (
                    <span className="text-muted-foreground italic">Névtelen</span>
                  )}
                </TableCell>
                <TableCell>{ruha.tajegyseg.nev}</TableCell>
                <TableCell>{ruha.tipus.nev}</TableCell>
                <TableCell>
                  {ruha.allapot || <span className="text-muted-foreground">—</span>}
                </TableCell>
                <TableCell>
                  <div className="space-y-0.5">
                    <Badge variant={STATUSZ_VARIANT[ruha.statusz] ?? "secondary"}>
                      {STATUSZ_LABEL[ruha.statusz] ?? ruha.statusz}
                    </Badge>
                    {ruha.aktívKolcsonzes && (
                      <p className="text-xs text-muted-foreground">
                        {ruha.aktívKolcsonzes.szemely.nev}
                      </p>
                    )}
                  </div>
                </TableCell>
                {isAdmin && (
                  <TableCell className="text-right">
                    <RuhaRowActions
                      ruha={ruha.forEdit}
                      tajegysegek={tajegysegek}
                      tipusok={tipusok}
                      szemelyek={szemelyek}
                      aktívKolcsonzes={ruha.aktívKolcsonzes}
                    />
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Lapozó */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-muted-foreground">
            {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} / {total} tétel
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(page - 1)}
              disabled={page <= 1}
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> Előző
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(page + 1)}
              disabled={page >= totalPages}
            >
              Következő <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* Tömeges törlés megerősítő dialógus */}
      <Dialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Tömeges törlés</DialogTitle>
            <DialogDescription>
              Biztosan törlöd a kijelölt{" "}
              <span className="font-medium">{selectedIds.size} ruhát</span>? Ez a művelet nem
              visszavonható.
            </DialogDescription>
          </DialogHeader>
          {bulkError && (
            <p className="text-sm text-destructive bg-destructive/8 rounded-md px-3 py-2 border border-destructive/20">
              {bulkError}
            </p>
          )}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Mégse</DialogClose>
            <Button
              variant="destructive"
              onClick={handleBulkDelete}
              disabled={isPendingDelete}
            >
              {isPendingDelete ? "Törlés..." : `${selectedIds.size} ruha törlése`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Képnéző lightbox */}
      {lightboxUrls.length > 0 && (
        <FotoNezo
          urls={lightboxUrls}
          index={lightboxIndex}
          onClose={() => setLightboxUrls([])}
          onChange={setLightboxIndex}
        />
      )}

      {/* Tömeges kiadás dialógus */}
      <Dialog
        open={bulkKiadasOpen}
        onOpenChange={(v) => {
          setBulkKiadasOpen(v);
          if (!v) setBulkError(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Tömeges kiadás</DialogTitle>
            <DialogDescription>
              {raktaronSelected} raktáron lévő ruha kiadása. Válaszd ki a személyt.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-1">
            <div className="grid gap-1.5">
              <Label htmlFor="bulk-szemely">Kinek?</Label>
              <select
                id="bulk-szemely"
                value={bulkSzemelyId}
                onChange={(e) => setBulkSzemelyId(e.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-popover text-popover-foreground pl-2.5 pr-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring/50 focus:border-ring cursor-pointer"
              >
                <option value="">Válassz személyt...</option>
                {szemelyek.map((sz) => (
                  <option key={sz.id} value={sz.id}>
                    {sz.nev}
                  </option>
                ))}
              </select>
            </div>
            {bulkError && (
              <p className="text-sm text-destructive bg-destructive/8 rounded-md px-3 py-2 border border-destructive/20">
                {bulkError}
              </p>
            )}
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Mégse</DialogClose>
            <Button onClick={handleBulkKiadas} disabled={isPendingKiadas || !bulkSzemelyId}>
              {isPendingKiadas ? "Kiadás..." : "Kiadás megerősítése"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
