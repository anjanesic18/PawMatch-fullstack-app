"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Fredoka, Figtree } from "next/font/google";
import { RiChat3Line } from "@remixicon/react";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });
const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600"] });

type ChatItem = {
  matchId: string;
  otherPet: {
    id: string;
    ime: string;
    vrsta: string;
    grad: string;
    avatar: string | null;
  };
  lastMessage: null | {
    text: string;
    createdAt: string;
    senderPetId: string;
  };
};

function formatTime(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function ChatInboxPage() {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [chats, setChats] = useState<ChatItem[]>([]);

  // da ne setujemo state ako nema promena (sprečava flicker)
  const sigRef = useRef<string>("");

  async function load(isBackground = false) {
    if (!isBackground) setLoading(true);
    if (!isBackground) setErr("");

    try {
      const res = await fetch("/api/chat", {
        credentials: "include",
        cache: "no-store",
      });
      const raw = await res.text();

      if (!res.ok) {
        if (!isBackground) setErr(`HTTP ${res.status} – ${raw.slice(0, 200)}`);
        return;
      }

      const data = JSON.parse(raw);
      const next: ChatItem[] = Array.isArray(data.chats) ? data.chats : [];

      // signature (matchId + createdAt + text) za detekciju promene
      const nextSig = next
        .map(
          (c) =>
            `${c.matchId}|${c.lastMessage?.createdAt ?? ""}|${c.lastMessage?.text ?? ""}`
        )
        .join("||");

      if (nextSig !== sigRef.current) {
        sigRef.current = nextSig;
        setChats(next);
      }
    } catch (e: any) {
      if (!isBackground) setErr(e?.message ?? "Fetch error");
    } finally {
      if (!isBackground) setLoading(false);
    }
  }

  useEffect(() => {
    load(false);

    // polling u pozadini (ne dira loading state)
    const t = setInterval(() => load(true), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <main
      className={`${figtree.className} px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-[96px]`}
    >
      <h1 className={`${fredoka.className} text-2xl font-semibold text-[#0e3a61]`}>
        Messages
      </h1>

      {loading && <p className="mt-6 text-sm text-[#0e3a61]/60">Loading...</p>}

      {!!err && <p className="mt-6 text-[13px] text-[#b8452f]">{err}</p>}

      {!loading && !err && chats.length === 0 && (
        <div className="mt-24 flex flex-col items-center text-center">
          <RiChat3Line size={40} className="text-[#0e3a61]/25" />
          <p className="mt-3 text-[15px] font-medium text-[#0e3a61]/70">
            No messages yet
          </p>
          <p className="mt-1 text-[13px] text-[#0e3a61]/50">
            Match with a pet to start chatting.
          </p>
        </div>
      )}

      {!loading && !err && chats.length > 0 && (
        <div className="mt-5 space-y-3">
          {chats.map((c) => {
            const avatar = c.otherPet.avatar;

            return (
              <Link
                key={c.matchId}
                href={`/chat/${c.matchId}`}
                className="flex items-center gap-3 rounded-2xl bg-white px-3.5 py-3 shadow-[0_2px_10px_rgba(14,58,97,0.06)] transition active:scale-[0.99]"
              >
                <div className="h-[52px] w-[52px] shrink-0 overflow-hidden rounded-full bg-[#f97d2b]/15">
                  {avatar ? (
                    <img
                      src={avatar}
                      alt={c.otherPet.ime}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      className={`${fredoka.className} grid h-full w-full place-items-center text-xl font-semibold text-[#f97d2b]`}
                    >
                      {c.otherPet.ime.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[16px] font-semibold text-[#0e3a61]">
                      {c.otherPet.ime}
                    </p>
                    <p className="shrink-0 text-xs text-[#0e3a61]/45">
                      {formatTime(c.lastMessage?.createdAt)}
                    </p>
                  </div>

                  <p className="mt-0.5 truncate text-[14px] text-[#0e3a61]/60">
                    {c.lastMessage?.text ?? "No messages yet."}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}