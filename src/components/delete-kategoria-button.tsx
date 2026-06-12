"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";

type Props = {
  id: string;
  inUse: boolean;
  action: (id: string) => Promise<void>;
};

export default function DeleteKategoriaButton({ id, inUse, action }: Props) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      disabled={isPending || inUse}
      title={inUse ? "Nem törölhető: ruhák hivatkoznak rá" : "Törlés"}
      onClick={() => startTransition(() => action(id))}
      className="text-muted-foreground hover:text-destructive shrink-0"
    >
      <Trash2 className="h-4 w-4" />
    </Button>
  );
}
