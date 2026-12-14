"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Fredoka, Figtree } from "next/font/google";
import {
  RiArrowLeftLine,
  RiChat3Line,
  RiCloseLine,
  RiHeart3Fill,
  RiHeart3Line,
  RiCheckLine,
  RiErrorWarningLine,
} from "@remixicon/react";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });
const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600"] });

type PetImage = {
  id: string;
  url: string;
  sortOrder: number;
};

type PetDetails = {
  id: string;
  ime: string;
  opis: string;
  vrsta: string;
  datumRodjenja?: string | null;
  pol?: string | null;
  grad?: string | null;
  interesovanja?: string | null;
  images?: PetImage[];
  vlasnikId?: string;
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

export default function PetProfilePage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string | undefined;

  const [pet, setPet] = useState<PetDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [liking, setLiking] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeMsg, setLikeMsg] = useState<string | null>(null);
  const [likeErr, setLikeErr] = useState<string | null>(null);

  // match stanje (da dugme bude poruka umesto srca)
  const [isMatched, setIsMatched] = useState(false);
  const [matchId, setMatchId] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    async function loadPet() {
      setLoading(true);
      setError(null);

      try {
        // 1) ucitaj pet profil
        const res = await fetch(`/api/pet/${id}`);
        const json = await res.json();

        if (!res.ok || !json.success) {
          setError(json?.error ?? "Couldn't load this profile.");
          setPet(null);
          return;
        }

        setPet(json.pet);

        // 2) proveri match status za ovog ljubimca
        try {
          const msRes = await fetch(`/api/matches/status?petId=${id}`);
          const msJson = await msRes.json();

          if (msRes.ok && msJson?.ok) {
            setIsMatched(!!msJson.matched);
            setMatchId(msJson.matchId ?? null);
          } else {
            setIsMatched(false);
            setMatchId(null);
          }
        } catch {
          setIsMatched(false);
          setMatchId(null);
        }
      } catch {
        setError("Something went wrong while loading.");
        setPet(null);
      } finally {
        setLoading(false);
      }
    }

    loadPet();
  }, [id]);

  async function handleLike() {
    if (!pet?.id) return;

    setLiking(true);
    setLikeMsg(null);
    setLikeErr(null);

    try {
      const res = await fetch("/api/swipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toPetId: pet.id, type: "like" }),
      });

      const json = await res.json();

      if (!res.ok) {
        setLikeErr(json?.error ?? "Couldn't send your like.");
        return;
      }

      setLiked(true);

      if (json?.matched) {
        setIsMatched(true);
        setMatchId(json.matchId ?? null);
        setLikeMsg("It's a match!");
      } else {
        setLikeMsg("Liked. Waiting for them to like you back.");
      }
    } catch {
      setLikeErr("Couldn't send your like.");
    } finally {
      setLiking(false);
    }
  }

  const plain = `${figtree.className} flex min-h-full flex-col bg-[#ebe9dd]`;

  if (!id) return <div className={`${plain} p-6 text-[#0e3a61]`}>Missing pet ID.</div>;

  if (loading) {
    return (
      <div className={`${plain} items-center justify-center text-[14px] text-[#0e3a61]/60`}>
        Loading…
      </div>
    );
  }

  if (error || !pet) {
    return (
      <div className={`${plain} px-5 pt-[calc(env(safe-area-inset-top)+16px)]`}>
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Back"
          className="grid h-10 w-10 place-items-center rounded-full border border-[#0e3a61]/25 text-[#0e3a61] transition active:bg-[#0e3a61]/10"
        >
          <RiArrowLeftLine size={20} />
        </button>
        <p className="mt-6 flex items-start gap-1.5 text-[14px] text-[#b8452f]">
          <RiErrorWarningLine size={16} className="mt-0.5 shrink-0" />
          {error ?? "No data."}
        </p>
      </div>
    );
  }

  const imgUrl = pet.images?.[0]?.url;
  const interests = (pet.interesovanja ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const meta = [sexText(pet.pol), ageText(pet.datumRodjenja), pet.grad]
    .filter(Boolean)
    .join(" • ");

  const speciesLabel = pet.vrsta === "cat" ? "Cat" : pet.vrsta === "dog" ? "Dog" : pet.vrsta;

  return (
    <div className={`${figtree.className} flex min-h-full flex-col`}>
      {/*
        FOTKA: pozicionirana u odnosu na okvir telefona (ne na skrol deo),
        zato ide do samog vrha, iza statusne trake, i ostaje na mestu dok se ploca skroluje.
      */}
      <div className="absolute inset-x-0 top-0 z-0 h-[400px] bg-[#0e3a61]/10">
        {imgUrl && (
          <img src={imgUrl} alt={pet.ime} className="h-full w-full object-cover" />
        )}
      </div>

      <button
        type="button"
        onClick={() => router.back()}
        aria-label="Back"
        className="absolute left-5 top-[calc(env(safe-area-inset-top)+12px)] z-30 grid h-10 w-10 place-items-center rounded-full bg-black/30 text-white backdrop-blur-sm transition active:scale-95 sm:top-[66px]"
      >
        <RiArrowLeftLine size={20} />
      </button>

      {/* prazan prostor u kome se vidi fotka (na desktopu je skrol deo 54px nize) */}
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

          {likeMsg && (
            <p className="mt-5 flex items-center gap-1.5 text-[13px] text-[#2f7d4f]">
              <RiCheckLine size={16} />
              {likeMsg}
            </p>
          )}
          {likeErr && (
            <p className="mt-5 flex items-start gap-1.5 text-[13px] text-[#b8452f]">
              <RiErrorWarningLine size={15} className="mt-0.5 shrink-0" />
              {likeErr}
            </p>
          )}
        </div>

        {/* DUGMAD: ravna traka iznad navigacije */}
             <div className="sticky bottom-0 z-10 mt-5 flex justify-center bg-[#ebe9dd] pb-[96px] pt-1">
               <div className="flex items-center gap-3 rounded-full bg-[#ebe9dd] p-2 shadow-[0_4px_14px_rgba(14,58,97,0.12)]">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Close"
            className="grid h-14 w-14 place-items-center rounded-full bg-[#0e3a61] text-white transition active:scale-95"
          >
            <RiCloseLine size={26} />
          </button>

          {isMatched && matchId ? (
            <button
              type="button"
              onClick={() => router.push(`/chat/${matchId}`)}
              aria-label="Message"
              className="grid h-14 w-14 place-items-center rounded-full bg-[#0e3a61] text-white transition active:scale-95"
            >
              <RiChat3Line size={24} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLike}
              disabled={liking || liked}
              aria-label="Like"
              className="grid h-14 w-14 place-items-center rounded-full bg-[#f97d2b] text-white transition active:scale-95 disabled:opacity-70"
            >
                           {liked ? <RiHeart3Fill size={24} /> : <RiHeart3Line size={24} />}
            </button>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}