"use client";

import RuhaDialog from "@/components/ruha-dialog";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

type Item = { id: string; nev: string };

export default function NewRuhaButton({
  tajegysegek,
  tipusok,
}: {
  tajegysegek: Item[];
  tipusok: Item[];
}) {
  return (
    <RuhaDialog
      tajegysegek={tajegysegek}
      tipusok={tipusok}
      trigger={(open) => (
        <Button onClick={open} className="w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" /> Új tétel
        </Button>
      )}
    />
  );
}
