"use client";

import { Input } from "@/components/ui/input";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useTransition, useState, useEffect, useRef } from "react";

export default function SearchInput() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();

  const [term, setTerm] = useState(searchParams.get("q") ?? "");
  const [isPending, startTransition] = useTransition();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const delay = setTimeout(() => {
      const params = new URLSearchParams();
      if (term) params.set("q", term);
      startTransition(() => {
        replace(term ? `${pathname}?${params.toString()}` : pathname);
      });
    }, 300);

    return () => clearTimeout(delay);
  }, [term]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative w-full max-w-sm">
      <Input
        type="search"
        placeholder="Keresés név vagy azonosító alapján..."
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        className="w-full"
      />
      {isPending && (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      )}
    </div>
  );
}
