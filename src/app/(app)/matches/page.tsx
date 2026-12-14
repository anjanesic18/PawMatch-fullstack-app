"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Fredoka, Figtree } from "next/font/google";
import { RiGroupLine } from "@remixicon/react";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });
const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600"] });

type MatchItem = {
  match: { id: string; createdAt: string | null };
  myPetId: string;
  otherPet: {
    id: string;
    ime: string;
    grad: string | null;
    images?: string[];
  };
};

export default function MatchesPage() {
  const [items, setItems] = useState<MatchItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const r = await fetch("/api/matches", { credentials: "include" });
      const data = await r.json();
      setItems(data.matches ?? []);
      setLoading(false);
    })();
  }, []);

  const frame = `${figtree.className} px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-[96px]`;

  const Title = (
    <h1 className={`${fredoka.className} text-2xl font-semibold text-[#0e3a61]`}>
      Matches
    </h1>
  );

  if (loading) {
    return (
      <main className={frame}>
        {Title}
        <p className="mt-6 text-sm text-[#0e3a61]/60">Loading...</p>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className={frame}>
        {Title}
        <div className="mt-24 flex flex-col items-center text-center">
          <RiGroupLine size={40} className="text-[#0e3a61]/25" />
          <p className="mt-3 text-[15px] font-medium text-[#0e3a61]/70">
            No matches yet
          </p>
          <p className="mt-1 text-[13px] text-[#0e3a61]/50">
            Keep swiping to find your first Pawmate.
          </p>
        </div>
      </main>
    );
  }

  // najnoviji su na početku (API ih vraća po datumu opadajuće)
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recent = items
    .filter((m) => m.match.createdAt && new Date(m.match.createdAt).getTime() >= weekAgo)
    .slice(0, 8);

  return (
    <main className={frame}>
      {Title}

            {/* Recent matches (samo poslednjih 7 dana) */}
      {recent.length > 0 && (
        <>
      <h2 className="mt-5 text-[14px] font-semibold text-[#0e3a61]/70">
        Recent matches
      </h2>
      <div className="-mx-5 mt-3 flex gap-3 overflow-x-auto px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {recent.map((m) => {
          const img = m.otherPet.images?.[0];
          return (
            <Link
              key={m.match.id}
              href={`/matches/${m.otherPet.id}?matchId=${m.match.id}`}
              aria-label={`Open ${m.otherPet.ime} profile`}
              className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-[20px] bg-[#f97d2b]/15 transition active:scale-95"
            >
              {img ? (
                <img
                  src={img}
                  alt={m.otherPet.ime}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className={`${fredoka.className} grid h-full w-full place-items-center text-xl font-semibold text-[#f97d2b]`}
                >
                  {m.otherPet.ime.charAt(0).toUpperCase()}
                </div>
              )}
            </Link>
          );
            })}
      </div>
        </>
      )}

      {/* Your matches */}
      <h2 className="mt-6 text-[14px] font-semibold text-[#0e3a61]/70">
        Your matches <span className="text-[#f97d2b]">{items.length}</span>
      </h2>

      <div className="mt-3 grid grid-cols-2 gap-3">
        {items.map((m) => {
          const img = m.otherPet.images?.[0];
          return (
            <Link
              key={m.match.id}
              href={`/matches/${m.otherPet.id}?matchId=${m.match.id}`}
              aria-label={`Open ${m.otherPet.ime} profile`}
              className="relative block aspect-[3/4] overflow-hidden rounded-[24px] bg-[#0e3a61]/10 shadow-[0_4px_16px_rgba(14,58,97,0.12)] transition active:scale-[0.98]"
            >
              {img ? (
                <img
                  src={img}
                  alt={m.otherPet.ime}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className={`${fredoka.className} grid h-full w-full place-items-center text-4xl font-semibold text-[#0e3a61]/30`}
                >
                  {m.otherPet.ime.charAt(0).toUpperCase()}
                </div>
              )}

              {/* lagan gradijent dole */}
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,0.65)_0%,rgba(0,0,0,0)_45%)]" />

              <div className="absolute inset-x-0 bottom-3 flex flex-col items-center gap-1.5 px-2 text-white">
                {m.otherPet.grad && (
                  <span className="rounded-full bg-black/30 px-2.5 py-0.5 text-[11px] font-medium">
                    {m.otherPet.grad}
                  </span>
                )}
                <p
                  className={`${fredoka.className} max-w-full truncate text-[18px] font-semibold leading-tight`}
                >
                  {m.otherPet.ime}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </main>
  );
}