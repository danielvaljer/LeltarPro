"use client";

import { useState, useTransition } from "react";
import { visszavetelRuha } from "@/lib/kolcsonzes-actions";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { LogIn } from "lucide-react";

type Props = {
  kolcsonzesId: string;
  kikinek: string;
  ruhaLabel: string;
  compact?: boolean;
};

export default function VissszavetelButton({
  kolcsonzesId,
  kikinek,
  ruhaLabel,
  compact,
}: Props) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleVissszavetel() {
    startTransition(async () => {
      await visszavetelRuha(kolcsonzesId);
      setOpen(false);
    });
  }

  return (
    <>
      {compact ? (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setOpen(true)}
          title="Visszavétel"
          className="text-muted-foreground hover:text-green-700"
        >
          <LogIn className="h-4 w-4" />
        </Button>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setOpen(true)}
          className="text-muted-foreground hover:text-green-700"
        >
          <LogIn className="h-4 w-4 mr-1" /> Visszavétel
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Ruha visszavétele</DialogTitle>
            <DialogDescription>
              <span className="font-medium">{ruhaLabel}</span> — jelenleg nála van:{" "}
              <span className="font-medium">{kikinek}</span>
              <br />
              Megerősíted a visszavételt?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Mégse</DialogClose>
            <Button onClick={handleVissszavetel} disabled={isPending}>
              {isPending ? "..." : "Visszavéve"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
