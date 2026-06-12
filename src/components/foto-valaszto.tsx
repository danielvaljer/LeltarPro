"use client";

import { useRef, useState } from "react";
import { compressImage } from "@/lib/image-compress";
import { Button } from "@/components/ui/button";
import FotoNezo from "@/components/foto-nezo";
import { Camera, ImagePlus, X, Loader2 } from "lucide-react";

export type StagedFile = {
  file: File;
  preview: string; // blob URL — revoke when done
};

type Props = {
  value: StagedFile[];
  onChange: (files: StagedFile[]) => void;
  disabled?: boolean;
};

export default function FotoValaszto({ value, onChange, disabled }: Props) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [compressing, setCompressing] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setCompressing(true);
    try {
      const newItems: StagedFile[] = [];
      for (const f of Array.from(files)) {
        const compressed = await compressImage(f);
        newItems.push({ file: compressed, preview: URL.createObjectURL(compressed) });
      }
      onChange([...value, ...newItems]);
    } finally {
      setCompressing(false);
      if (cameraRef.current) cameraRef.current.value = "";
      if (galleryRef.current) galleryRef.current.value = "";
    }
  }

  function remove(index: number) {
    if (lightboxIndex === index) setLightboxIndex(null);
    URL.revokeObjectURL(value[index].preview);
    onChange(value.filter((_, i) => i !== index));
  }

  const busy = disabled || compressing;
  const urls = value.map((f) => f.preview);

  return (
    <div className="space-y-2">
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleFiles(e.target.files)} />
      <input ref={galleryRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleFiles(e.target.files)} />

      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" className="flex-1" disabled={busy} onClick={() => cameraRef.current?.click()}>
          {compressing ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Camera className="mr-1.5 h-4 w-4" />}
          Fotózás
        </Button>
        <Button type="button" variant="outline" size="sm" className="flex-1" disabled={busy} onClick={() => galleryRef.current?.click()}>
          <ImagePlus className="mr-1.5 h-4 w-4" /> Tallózás
        </Button>
      </div>

      {value.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {value.map((item, i) => (
            <div key={item.preview} className="group relative aspect-square overflow-hidden rounded-md border bg-muted">
              <button
                type="button"
                className="absolute inset-0 z-10 cursor-zoom-in"
                aria-label="Nagyítás"
                onClick={() => setLightboxIndex(i)}
              />
              {/* blob URL — next/image nem kezeli, natív img a lokális előnézethez */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.preview} alt="Előnézet" className="absolute inset-0 h-full w-full object-cover" />
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); remove(i); }}
                disabled={disabled}
                aria-label="Eltávolítás"
                className="absolute right-1 top-1 z-20 rounded-full bg-black/55 p-1 text-white opacity-0 transition-opacity hover:bg-destructive group-hover:opacity-100 focus:opacity-100 disabled:opacity-40"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {lightboxIndex !== null && (
        <FotoNezo
          urls={urls}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChange={setLightboxIndex}
        />
      )}
    </div>
  );
}
