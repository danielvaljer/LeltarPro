"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X, ChevronLeft, ChevronRight } from "lucide-react";

type Props = {
  urls: string[];
  index: number;
  onClose: () => void;
  onChange: (i: number) => void;
};

export default function FotoNezo({ urls, index, onClose, onChange }: Props) {
  const hasPrev = index > 0;
  const hasNext = index < urls.length - 1;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft" && hasPrev) onChange(index - 1);
      else if (e.key === "ArrowRight" && hasNext) onChange(index + 1);
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [index, hasPrev, hasNext, onClose, onChange]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/92"
      onClick={onClose}
    >
      <button
        type="button"
        aria-label="Bezárás"
        className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-2 text-white hover:bg-white/25 transition-colors"
        onClick={onClose}
      >
        <X className="h-6 w-6" />
      </button>

      {hasPrev && (
        <button
          type="button"
          aria-label="Előző kép"
          className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/25 transition-colors"
          onClick={(e) => { e.stopPropagation(); onChange(index - 1); }}
        >
          <ChevronLeft className="h-7 w-7" />
        </button>
      )}

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={urls[index]}
        alt={`Fotó ${index + 1} / ${urls.length}`}
        className="max-h-[92vh] max-w-[92vw] rounded object-contain shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        draggable={false}
      />

      {hasNext && (
        <button
          type="button"
          aria-label="Következő kép"
          className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/25 transition-colors"
          onClick={(e) => { e.stopPropagation(); onChange(index + 1); }}
        >
          <ChevronRight className="h-7 w-7" />
        </button>
      )}

      {urls.length > 1 && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-4 py-1.5 text-sm text-white tabular-nums">
          {index + 1} / {urls.length}
        </div>
      )}
    </div>,
    document.body
  );
}
