"use client";

import { useEffect, useState } from "react";
import { Fredoka, Figtree } from "next/font/google";
import { RiCloseLine, RiHeart3Line, RiMapPin2Fill } from "@remixicon/react";
import PetCard from "@/components/PetCard";
import { shuffleArray } from "@/lib/selectors";
import type { PetProfile } from "@/lib/types";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });
const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600"] });

export default function Home() {
  const [pets, setPets] = useState<PetProfile[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  // učitaj discover listu (bez mog pet-a)
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);

        const res = await fetch("/api/discover", {
          credentials: "include",
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err?.error ?? "Greška pri učitavanju ljubimaca");
        }

        const data = await res.json();
        setPets(shuffleArray(data.pets ?? []));
        setIndex(0);
      } catch (e: any) {
        console.error("DISCOVER ERROR:", e.message);
        setPets([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const currentPet = pets[index];

  useEffect(() => {
    if (index >= pets.length && pets.length > 0) {
      setIndex(0);
    }
  }, [index, pets.length]);

  function nextPet() {
    setIndex((i) => i + 1);
  }

  async function swipe(type: "like" | "pass") {
    if (!currentPet) return;

    await fetch("/api/swipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ toPetId: currentPet.id, type }),
    });

    if (type === "like") {
      // izbaci currentPet iz liste, index ostaje isti
      setPets((prev) => prev.filter((p) => p.id !== currentPet.id));
    } else {
      nextPet();
    }
  }

  const Header = (
    <header className="shrink-0">
      <p className="flex items-center gap-1 text-[14px] font-medium text-[#0e3a61]/70">
        <RiMapPin2Fill size={14} className="text-[#f97d2b]" />
        Belgrade
      </p>
      <h1 className={`${fredoka.className} text-2xl font-semibold text-[#0e3a61]`}>
        Find your Pawmate
      </h1>
    </header>
  );

      const frame = `${figtree.className} flex h-full flex-col px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-[96px]`;

  if (loading) {
    return (
      <div className={frame}>
        {Header}
        <p className="mt-4 text-sm text-[#0e3a61]/60">Loading...</p>
      </div>
    );
  }

  if (!currentPet) {
    return (
      <div className={frame}>
        {Header}
        <p className="mt-4 text-sm text-[#0e3a61]/60">No more pets to show right now.</p>
      </div>
    );
  }

  return (
    <div className={frame}>
      {Header}

      {/* slobodan prostor se deli ravnomerno iznad i ispod kartice */}
      <div className="flex min-h-0 flex-1 items-center">
        {/* max-h-[600px] određuje koliko je kartica visoka */}
        <div className="relative h-full max-h-[600px] w-full">
          {/* kartica ostavlja 30px dole, da dugmad vire pola ispod nje */}
          <div className="absolute inset-x-0 bottom-[30px] top-0">
            <PetCard pet={currentPet} />
          </div>

          <div className="absolute inset-x-0 bottom-0 z-30 flex justify-center gap-5">
            <button
              onClick={() => swipe("pass")}
              aria-label="Pass"
              className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-white text-[#f97d2b] shadow-[0_6px_16px_rgba(14,58,97,0.18)] transition active:scale-95"
            >
              <RiCloseLine size={28} />
            </button>

            <button
              onClick={() => swipe("like")}
              aria-label="Like"
              className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-[#f97d2b] text-white shadow-[0_6px_16px_rgba(14,58,97,0.18)] transition active:scale-95"
            >
              <RiHeart3Line size={28} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}