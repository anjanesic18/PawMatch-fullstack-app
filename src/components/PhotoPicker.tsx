"use client";

import { ChangeEvent, useRef, useState } from "react";
import { Fredoka } from "next/font/google";
import { RiCameraLine, RiImageLine } from "@remixicon/react";
import { uploadPhoto } from "@/lib/uploadPhoto";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });

type Props = {
  value: string; // data URL (ili URL) slike, prazno ako nema
  onChange: (url: string) => void;
  onError?: (msg: string) => void;
  capture?: "user" | "environment"; // user = prednja kamera (selfi)
  sizeClass?: string; // veličina kruga, npr. "h-28 w-28"
  hint?: string; // tekst ispod kruga dok slika nije izabrana
  alt?: string;
};

/*
  Okrugla slika + izbor "Take photo / Choose from library".
  Prozor za izbor se pozicionira u najbliži roditelj sa "relative"
  (u formama je to okvir telefona).
*/
export default function PhotoPicker({
  value,
  onChange,
  onError,
  capture = "user",
  sizeClass = "h-28 w-28",
  hint,
  alt = "Photo",
}: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const libraryRef = useRef<HTMLInputElement>(null);

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // da se ista slika može izabrati ponovo
    if (!file) return;

    setSheetOpen(false);
    setLoading(true);
    try {
      const url = await uploadPhoto(file);
      onChange(url);
    } catch (err: any) {
      onError?.(err?.message ?? "Couldn't load the photo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-label="Add photo"
          className={`relative ${sizeClass} overflow-hidden rounded-full border-2 border-dashed border-[#0e3a61]/25 bg-white transition active:opacity-80`}
          style={value ? { borderStyle: "solid", borderColor: "#f97d2b" } : undefined}
        >
          {value ? (
            <img src={value} alt={alt} className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-[#0e3a61]/60">
              <RiCameraLine size={26} />
              <span className="text-[12px] font-medium">
                {loading ? "Loading..." : "Add photo"}
              </span>
            </span>
          )}
        </button>

        {value ? (
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="mt-2 text-[13px] font-medium text-[#1f64b4]"
          >
            Change photo
          </button>
        ) : (
          hint && (
            <p className="mt-2 max-w-[260px] text-center text-[12px] leading-snug text-[#0e3a61]/50">
              {hint}
            </p>
          )
        )}
      </div>

      {/* Skriveni izbori fajla: kamera i biblioteka */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture={capture}
        className="hidden"
        onChange={onPick}
      />
      <input
        ref={libraryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onPick}
      />

      {/* Dno ekrana: Take photo / Choose from library */}
      {sheetOpen && (
        <div
                 className="absolute inset-0 z-[60] flex items-end bg-black/40"
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-[#ebe9dd] px-6 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#0e3a61]/20" />
            <p className={`${fredoka.className} mb-3 text-[18px] font-semibold text-[#0e3a61]`}>
              Add a photo
            </p>

            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="flex h-14 w-full items-center gap-3 rounded-2xl bg-white px-4 text-[15px] font-medium text-[#0e3a61] transition active:opacity-80"
            >
              <RiCameraLine size={22} /> Take photo
            </button>
            <button
              type="button"
              onClick={() => libraryRef.current?.click()}
              className="mt-2 flex h-14 w-full items-center gap-3 rounded-2xl bg-white px-4 text-[15px] font-medium text-[#0e3a61] transition active:opacity-80"
            >
              <RiImageLine size={22} /> Choose from library
            </button>
            <button
              type="button"
              onClick={() => setSheetOpen(false)}
              className="mt-3 h-12 w-full text-[15px] font-medium text-[#0e3a61]/60"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}