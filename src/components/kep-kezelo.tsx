"use client";

import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import { compressImage } from "@/lib/image-compress";
import { uploadKep, deleteKep } from "@/lib/image-actions";
import { Button } from "@/components/ui/button";
import FotoNezo from "@/components/foto-nezo";
import { Camera, ImagePlus, Loader2, Trash2 } from "lucide-react";

export type KepItem = { id: string; url: string };

type Props = {
  ruhaId: string;
  kepek: KepItem[];
};

export default function KepKezelo({ ruhaId, kepek }: Props) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const compressed = await compressImage(file);
        const fd = new FormData();
        fd.append("file", compressed);
        const result = await uploadKep(ruhaId, null, fd);
        if (result?.error) {
          setError(result.error);
          break;
        }
      }
    } catch {
      setError("Nem sikerült feldolgozni a képet.");
    } finally {
      setUploading(false);
      if (cameraRef.current) cameraRef.current.value = "";
      if (galleryRef.current) galleryRef.current.value = "";
    }
  }

  function handleDelete(kepId: string) {
    startDelete(async () => {
      await deleteKep(kepId);
      // Ha a törölt kép volt nyitva a lightboxban, zárjuk be.
      setLightboxIndex(null);
    });
  }

  const busy = uploading || isDeleting;
  const urls = kepek.map((k) => k.url);

  return (
    <div className="space-y-3">
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleFiles(e.target.files)} />
      <input ref={galleryRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleFiles(e.target.files)} />

      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" className="flex-1" disabled={busy} onClick={() => cameraRef.current?.click()}>
          {uploading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Camera className="mr-1.5 h-4 w-4" />}
          Fotózás
        </Button>
        <Button type="button" variant="outline" size="sm" className="flex-1" disabled={busy} onClick={() => galleryRef.current?.click()}>
          <ImagePlus className="mr-1.5 h-4 w-4" /> Tallózás
        </Button>
      </div>

      {error && (
        <p className="text-xs text-destructive bg-destructive/8 rounded-md px-2 py-1.5 border border-destructive/20">
          {error}
        </p>
      )}

      {kepek.length > 0 ? (
        <div className="grid grid-cols-3 gap-2">
          {kepek.map((kep, i) => (
            <div key={kep.id} className="group relative aspect-square overflow-hidden rounded-md border bg-muted">
              <button
                type="button"
                className="absolute inset-0 z-10 cursor-zoom-in"
                aria-label="Nagyítás"
                onClick={() => setLightboxIndex(i)}
              />
              <Image
                src={kep.url}
                alt="Ruha fotó"
                fill
                sizes="(max-width: 640px) 33vw, 120px"
                className="object-cover"
              />
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); handleDelete(kep.id); }}
                disabled={busy}
                aria-label="Kép törlése"
                className="absolute right-1 top-1 z-20 rounded-full bg-black/55 p-1 text-white opacity-0 transition-opacity hover:bg-destructive group-hover:opacity-100 focus:opacity-100 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground text-center py-2">
          Még nincs feltöltött kép.
        </p>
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
