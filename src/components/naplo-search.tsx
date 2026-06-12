"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useEffect, useRef, useTransition } from "react";
import { Input } from "@/components/ui/input";

export default function NaploSearch() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();
  const [isPending, startTransition] = useTransition();

  const q = searchParams.get("q") ?? "";
  const [term, setTerm] = useState(q);
  const isFirstRender = useRef(true);

  // URL → input szinkron (pl. böngésző vissza gomb)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTerm(q);
  }, [q]);

  // Debounce-olt keresés; a "muvelet" szűrő megmarad, a lapszám nullázódik
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const delay = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (term) params.set("q", term);
      else params.delete("q");
      params.delete("page");
      startTransition(() => replace(`${pathname}?${params.toString()}`));
    }, 300);
    return () => clearTimeout(delay);
  }, [term]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative">
      <Input
        type="search"
        placeholder="Keresés: célpont, részletek, felhasználó..."
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        className="h-8 text-sm"
      />
      {isPending && (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      )}
    </div>
  );
}
