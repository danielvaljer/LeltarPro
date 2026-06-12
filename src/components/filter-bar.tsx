"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useTransition, useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

type Item = { id: string; nev: string };

type Props = {
  tajegysegek: Item[];
  tipusok: Item[];
  szemelyek: Item[];
};

const STATUSZ_OPCIOK = [
  { value: "RAKTARON", label: "Raktáron" },
  { value: "KIADVA", label: "Kiadva" },
  { value: "SELEJTEZVE", label: "Selejtezve" },
];

function FilterSelect({
  value,
  onChange,
  children,
}: {
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-8 rounded-lg border border-input bg-popover text-popover-foreground pl-2.5 pr-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring/50 focus:border-ring cursor-pointer"
    >
      {children}
    </select>
  );
}

export default function FilterBar({ tajegysegek, tipusok, szemelyek }: Props) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();
  const [isPending, startTransition] = useTransition();

  const q = searchParams.get("q") ?? "";
  const tajegyseg = searchParams.get("tajegyseg") ?? "";
  const tipus = searchParams.get("tipus") ?? "";
  const statusz = searchParams.get("statusz") ?? "";
  const szemely = searchParams.get("szemely") ?? "";

  const [term, setTerm] = useState(q);
  const isFirstRender = useRef(true);

  // Sync text term when URL changes (e.g. browser back)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTerm(q);
  }, [q]);

  // Debounced text search
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const delay = setTimeout(() => {
      updateParam("q", term || null);
    }, 300);
    return () => clearTimeout(delay);
  }, [term]); // eslint-disable-line react-hooks/exhaustive-deps

  function updateParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete("page");
    startTransition(() => replace(`${pathname}?${params.toString()}`));
  }

  const hasFilters = term || tajegyseg || tipus || statusz || szemely;

  function clearAll() {
    setTerm("");
    startTransition(() => replace(pathname));
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Szöveges keresés */}
      <div className="relative min-w-[180px] flex-1">
        <Input
          type="search"
          placeholder="Keresés azonosító, megjegyzés..."
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          className="h-8 text-sm"
        />
        {isPending && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        )}
      </div>

      {/* Tájegység */}
      {tajegysegek.length > 0 && (
        <FilterSelect value={tajegyseg} onChange={(v) => updateParam("tajegyseg", v || null)}>
          <option value="">Minden tájegység</option>
          {tajegysegek.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nev}
            </option>
          ))}
        </FilterSelect>
      )}

      {/* Típus */}
      {tipusok.length > 0 && (
        <FilterSelect value={tipus} onChange={(v) => updateParam("tipus", v || null)}>
          <option value="">Minden típus</option>
          {tipusok.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nev}
            </option>
          ))}
        </FilterSelect>
      )}

      {/* Státusz */}
      <FilterSelect value={statusz} onChange={(v) => updateParam("statusz", v || null)}>
        <option value="">Minden státusz</option>
        {STATUSZ_OPCIOK.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </FilterSelect>

      {/* Személy */}
      {szemelyek.length > 0 && (
        <FilterSelect value={szemely} onChange={(v) => updateParam("szemely", v || null)}>
          <option value="">Bárkinél</option>
          {szemelyek.map((sz) => (
            <option key={sz.id} value={sz.id}>
              {sz.nev}
            </option>
          ))}
        </FilterSelect>
      )}

      {/* Szűrők törlése */}
      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={clearAll}
          className="h-8 text-muted-foreground hover:text-foreground"
        >
          <X className="h-3.5 w-3.5 mr-1" />
          Törlés
        </Button>
      )}
    </div>
  );
}
