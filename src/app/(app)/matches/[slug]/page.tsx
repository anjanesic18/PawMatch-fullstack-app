"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Fredoka, Figtree } from "next/font/google";
import {
  RiArrowLeftLine,
  RiChat3Line,
  RiCloseLine,
  RiErrorWarningLine,
} from "@remixicon/react";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });
const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600"] });

type PetImageDto = {
  id: string;
  url: string;
  sortOrder: number;
};

type PetDto = {
  id: string;
  ime: string;
  opis: string;
  vrsta: string;
  datumRodjenja?: string | null;
  pol?: string | null;
  grad?: string | null;
  interesovanja?: string | null;
  images?: PetImageDto[];
};

function ageText(d?: string | null) {
  if (!d) return "";
  const b = new Date(d);
  if (isNaN(b.getTime())) return "";
  const now = new Date();
  let months =
    (now.getFullYear() - b.getFullYear()) * 12 + now.getMonth() - b.getMonth();
  if (now.getDate() < b.getDate()) months--;
  if (months < 0) return "";
  if (months < 12) return `${months} mo`;
  const y = Math.floor(months / 12);
  return `${y} ${y === 1 ? "year" : "years"}`;
}

function sexText(p?: string | null) {
  if (p === "male") return "Male";
  if (p === "female") return "Female";
  return "";
}

export default function MatchedPetPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const matchId = searchParams.get("matchId");

  const [pet, setPet] = useState<PetDto | null>(null);
  const [loading, setLoading] = useState(true);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [unmatching, setUnmatching] = useState(false);
  const [unmatchErr, setUnmatchErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const res = await fetch(`/api/pet/${slug}`);
      const data = await res.json().catch(() => ({}));
      setPet(data.pet ?? null);
      setLoading(false);
    })();
  }, [slug]);

  async function unmatch() {
    if (!matchId) return;

    setUnmatching(true);
    setUnmatchErr(null);

    try {
      const res = await fetch(`/api/matches/${matchId}`, { method: "DELETE" });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setUnmatchErr(data?.error ?? "Couldn't unmatch. Try again.");
        setConfirmOpen(false);
        return;
      }

      router.replace("/matches");
    } catch {
      setUnmatchErr("Couldn't unmatch. Try again.");
      setConfirmOpen(false);
    } finally {
      setUnmatching(false);
    }
  }

  const plain = `${figtree.className} flex min-h-full flex-col bg-[#ebe9dd]`;

  if (loading) {
    return (
      <div className={`${plain} items-center justify-center text-[14px] text-[#0e3a61]/60`}>
        Loading…
      </div>
    );
  }

  if (!pet) {
    return (
      <div className={`${plain} px-5 pt-[calc(env(safe-area-inset-top)+16px)]`}>
        <Link
          href="/matches"
          aria-label="Back"
          className="grid h-10 w-10 place-items-center rounded-full border border-[#0e3a61]/25 text-[#0e3a61] transition active:bg-[#0e3a61]/10"
        >
          <RiArrowLeftLine size={20} />
        </Link>
        <p className="mt-6 flex items-start gap-1.5 text-[14px] text-[#b8452f]">
          <RiErrorWarningLine size={16} className="mt-0.5 shrink-0" />
          Couldn't find this pet.
        </p>
      </div>
    );
  }

  const imgUrl = pet.images?.[0]?.url;
  const interests =
    pet.interesovanja?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];

  const meta = [sexText(pet.pol), ageText(pet.datumRodjenja), pet.grad]
    .filter(Boolean)
    .join(" • ");

  const speciesLabel = pet.vrsta === "cat" ? "Cat" : pet.vrsta === "dog" ? "Dog" : pet.vrsta;

  return (
    <div className={`${figtree.className} flex min-h-full flex-col`}>
      {/* FOTKA: do vrha okvira, iza statusne trake; ostaje na mestu dok se ploca skroluje */}
      <div className="absolute inset-x-0 top-0 z-0 h-[400px] bg-[#0e3a61]/10">
        {imgUrl && (
          <img src={imgUrl} alt={pet.ime} className="h-full w-full object-cover" />
        )}
      </div>

      <Link
        href="/matches"
        aria-label="Back"
        className="absolute left-5 top-[calc(env(safe-area-inset-top)+12px)] z-30 grid h-10 w-10 place-items-center rounded-full bg-black/30 text-white backdrop-blur-sm transition active:scale-95 sm:top-[66px]"
      >
        <RiArrowLeftLine size={20} />
      </Link>

      <div className="h-[372px] shrink-0 sm:h-[318px]" />

      {/* PLOCA SA PODACIMA */}
      <div className="relative z-10 flex flex-1 flex-col rounded-t-[28px] bg-[#ebe9dd] px-5 pt-6">
        <div>
          <span className="inline-block rounded-full bg-[#f97d2b] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
            {speciesLabel}
          </span>

          <h1 className={`${fredoka.className} mt-2 text-[28px] font-semibold leading-tight text-[#0e3a61]`}>
            {pet.ime}
          </h1>
          {meta && <p className="mt-1 text-[14px] text-[#0e3a61]/70">{meta}</p>}

          {pet.opis && (
            <>
              <h2 className={`${fredoka.className} mt-6 text-[17px] font-semibold text-[#0e3a61]`}>
                About
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-[#0e3a61]">{pet.opis}</p>
            </>
          )}

          {interests.length > 0 && (
            <>
              <h2 className={`${fredoka.className} mt-6 text-[17px] font-semibold text-[#0e3a61]`}>
                Interests
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {interests.map((i) => (
                  <span
                    key={i}
                    className="rounded-full border border-[#0e3a61]/15 bg-white px-4 py-2 text-[14px] font-medium text-[#0e3a61]"
                  >
                    {i}
                  </span>
                ))}
              </div>
            </>
          )}

          {unmatchErr && (
            <p className="mt-5 flex items-start gap-1.5 text-[13px] text-[#b8452f]">
              <RiErrorWarningLine size={15} className="mt-0.5 shrink-0" />
              {unmatchErr}
            </p>
          )}
        </div>

        {/* DUGMAD: unmatch i poruka */}
        <div className="sticky bottom-0 z-10 mt-5 flex justify-center bg-[#ebe9dd] pb-[96px] pt-1">
          <div className="flex items-center gap-3 rounded-full bg-[#ebe9dd] p-2 shadow-[0_4px_14px_rgba(14,58,97,0.12)]">
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={!matchId}
              aria-label="Unmatch"
              className="grid h-14 w-14 place-items-center rounded-full bg-[#0e3a61] text-white transition active:scale-95 disabled:opacity-50"
            >
              <RiCloseLine size={26} />
            </button>

            <button
              type="button"
              onClick={() => matchId && router.push(`/chat/${matchId}`)}
              disabled={!matchId}
              aria-label="Message"
              className="grid h-14 w-14 place-items-center rounded-full bg-[#f97d2b] text-white transition active:scale-95 disabled:opacity-50"
            >
              <RiChat3Line size={24} />
            </button>
          </div>
        </div>
      </div>

      <ConfirmDeleteModal
        open={confirmOpen}
        title="Unmatch"
        description={`Remove ${pet.ime} from your matches? Your chat with them will be deleted too.`}
        confirmLabel="Unmatch"
        loadingLabel="Removing..."
        onCancel={() => setConfirmOpen(false)}
        onConfirm={unmatch}
        loading={unmatching}
      />
    </div>
  );
}