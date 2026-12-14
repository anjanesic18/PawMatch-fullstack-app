import { Fredoka, Figtree } from "next/font/google";
import type { PetProfile } from "@/lib/types";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });
const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600"] });

type CardPet = PetProfile & {
  distanceKm?: number | null;
  opstina?: string | null;
};

export default function PetCard({ pet }: { pet: CardPet }) {
  const firstImage =
    typeof pet.images?.[0] === "string"
      ? (pet.images?.[0] as string)
      : (pet.images?.[0] as any)?.url;

  // "3.1km • Palilula, Belgrade" – prikazuje samo ono što postoji
  const place = [pet.opstina, pet.grad].filter(Boolean).join(", ");
  const distance =
    typeof pet.distanceKm === "number" ? `${pet.distanceKm.toFixed(1)}km` : "";
  const meta = [distance, place].filter(Boolean).join(" • ");

  return (
    <div
      className={`${figtree.className} h-full w-full overflow-hidden rounded-[30px] bg-[#0e3a61]/10 shadow-[0_10px_30px_rgba(14,58,97,0.18)]`}
    >
      <div className="relative h-full w-full">
        {firstImage ? (
          <img src={firstImage} alt={pet.ime} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[#0e3a61]/40">
            No image
          </div>
        )}

        {/* lagan gradient samo u donjem delu */}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,0.7)_0%,rgba(0,0,0,0)_48%)]" />

        <div className="absolute inset-x-0 bottom-12 px-5 text-white">
          <div className="mb-2 inline-flex rounded-full bg-[#f97d2b] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
            {pet.vrsta === "dog" ? "Dog" : "Cat"}
          </div>

          <p className={`${fredoka.className} text-[28px] font-semibold leading-none`}>
            {pet.ime}
          </p>

          {meta && (
            <p className="mt-1.5 text-[15px] font-medium text-white/90">{meta}</p>
          )}

          {!!pet.interesovanja?.length && (
            <div className="mt-3 flex flex-wrap gap-2">
              {pet.interesovanja.slice(0, 4).map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-white/20 px-3 py-1 text-[13px] font-medium text-white"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}