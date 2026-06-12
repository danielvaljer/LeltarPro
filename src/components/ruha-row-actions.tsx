"use client";

import RuhaDialog, { type RuhaForEdit } from "@/components/ruha-dialog";
import DeleteRuhaButton from "@/components/delete-ruha-button";
import KiadasButton from "@/components/kiadas-button";
import VissszavetelButton from "@/components/visszavetel-button";
import { Button } from "@/components/ui/button";
import { Pencil } from "lucide-react";

type Item = { id: string; nev: string };

export type AktívKolcsonzes = {
  id: string;
  szemely: { id: string; nev: string };
} | null;

type Props = {
  ruha: RuhaForEdit;
  tajegysegek: Item[];
  tipusok: Item[];
  szemelyek: Item[];
  aktívKolcsonzes: AktívKolcsonzes;
  compact?: boolean;
};

export default function RuhaRowActions({
  ruha,
  tajegysegek,
  tipusok,
  szemelyek,
  aktívKolcsonzes,
  compact,
}: Props) {
  const label = ruha.nev?.trim() || ruha.azonosito;

  return (
    <div className="flex items-center justify-end gap-1">
      <RuhaDialog
        ruha={ruha}
        tajegysegek={tajegysegek}
        tipusok={tipusok}
        trigger={(open) =>
          compact ? (
            <Button variant="ghost" size="icon-sm" onClick={open} title="Módosítás">
              <Pencil className="h-4 w-4" />
            </Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={open}>
              <Pencil className="h-4 w-4 mr-1" /> Módosít
            </Button>
          )
        }
      />
      <DeleteRuhaButton id={ruha.id} label={label} compact={compact} />

      {ruha.statusz === "RAKTARON" && (
        <KiadasButton
          ruhaId={ruha.id}
          ruhaLabel={label}
          szemelyek={szemelyek}
          compact={compact}
        />
      )}
      {ruha.statusz === "KIADVA" && aktívKolcsonzes && (
        <VissszavetelButton
          kolcsonzesId={aktívKolcsonzes.id}
          kikinek={aktívKolcsonzes.szemely.nev}
          ruhaLabel={label}
          compact={compact}
        />
      )}
    </div>
  );
}
