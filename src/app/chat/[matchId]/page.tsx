"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Fredoka, Figtree } from "next/font/google";
import { RiArrowLeftLine, RiSendPlane2Fill } from "@remixicon/react";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });
const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600"] });

type MessageDto = {
  id: string;
  senderPetId: string;
  text: string;
  createdAt: string;
};

export default function ChatPage() {
  const router = useRouter();
  const params = useParams();
  const matchId = (params?.matchId as string) ?? "";

  const [messages, setMessages] = useState<MessageDto[]>([]);
  const [myPetId, setMyPetId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string>("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [otherName, setOtherName] = useState<string>("Chat");
  const [otherAvatar, setOtherAvatar] = useState<string | null>(null);

  const sigRef = useRef<string>("");
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const didInitialScrollRef = useRef(false);

  const apiUrl = useMemo(() => {
    if (!matchId) return "";
    return `/api/matches/${matchId}/message`;
  }, [matchId]);

  function scrollToBottom() {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }

  async function load(isBackground = false) {
    if (!apiUrl) return;

    if (!isBackground) setLoading(true);
    if (!isBackground) setErr("");

    try {
      const res = await fetch(apiUrl, {
        credentials: "include",
        cache: "no-store",
      });
      const raw = await res.text();

      if (!res.ok) {
        if (!isBackground) setErr(`HTTP ${res.status} – ${raw.slice(0, 200)}`);
        return;
      }

      const data = JSON.parse(raw);

      const nextOtherName = data?.otherPet?.ime ?? "Chat";
      const nextOtherAvatar = data?.otherPet?.avatar ?? null;
      const nextMyPetId = data?.myPetId ?? null;

      const nextMessages: MessageDto[] = Array.isArray(data.messages)
        ? data.messages
        : [];

      // signature (poslednja poruka je dovoljna)
      const last = nextMessages[nextMessages.length - 1];
      const nextSig = `${last?.id ?? ""}|${last?.createdAt ?? ""}|${last?.text ?? ""}|${nextMessages.length}`;

      setOtherName(nextOtherName);
      setOtherAvatar(nextOtherAvatar);
      setMyPetId(nextMyPetId);

      // update messages samo ako ima promene
      if (nextSig !== sigRef.current) {
        sigRef.current = nextSig;
        setMessages(nextMessages);

        // skroluj dole kad dođe novo
        setTimeout(scrollToBottom, 0);
      }
    } catch (e: any) {
      if (!isBackground) setErr(e?.message ?? "Fetch error");
    } finally {
      if (!isBackground) setLoading(false);
    }
  }

  useEffect(() => {
    if (!matchId) return;

    load(false);

    // polling (pozadinski)
    const t = setInterval(() => load(true), 900);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchId]);

  // INITIAL SCROLL kad se prvi put učitaju poruke
  useEffect(() => {
    if (loading) return;
    if (err) return;
    if (didInitialScrollRef.current) return;
    if (messages.length === 0) return;

    didInitialScrollRef.current = true;

    bottomRef.current?.scrollIntoView({
      behavior: "auto",
      block: "end",
    });
  }, [loading, err, messages.length]);

  async function send() {
    const t = text.trim();
    if (!t || !apiUrl || sending) return;

    setSending(true);
    setErr("");

    try {
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ text: t }),
      });

      const raw = await res.text();
      if (!res.ok) {
        setErr(`HTTP ${res.status} – ${raw.slice(0, 200)}`);
        return;
      }

      const data = JSON.parse(raw);
      const msg = data?.message as MessageDto | undefined;

      setText("");

      if (msg?.id) {
        setMessages((prev) => {
          // spreči dupliranje ako polling u međuvremenu povuče isto
          if (prev.some((x) => x.id === msg.id)) return prev;
          const next = [...prev, msg];
          sigRef.current = `${msg.id}|${msg.createdAt}|${msg.text}|${next.length}`;
          return next;
        });

        setTimeout(scrollToBottom, 0);
      } else {
        await load(true);
      }
    } catch (e: any) {
      setErr(e?.message ?? "Send error");
    } finally {
      setSending(false);
    }
  }

  return (
    <main
      className={`${figtree.className} flex h-full flex-col px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-5`}
    >
      {/* header */}
      <div className="flex shrink-0 items-center gap-3">
        <button
          onClick={() => router.back()}
          className="grid h-10 w-10 place-items-center rounded-full border border-[#0e3a61]/20 text-[#0e3a61] transition active:opacity-70"
          type="button"
          aria-label="Back"
        >
          <RiArrowLeftLine size={20} />
        </button>

        <div className="h-10 w-10 overflow-hidden rounded-full bg-[#f97d2b]/15">
          {otherAvatar ? (
            <img
              src={otherAvatar}
              alt={otherName}
              className="h-full w-full object-cover"
            />
          ) : (
            <div
              className={`${fredoka.className} grid h-full w-full place-items-center text-lg font-semibold text-[#f97d2b]`}
            >
              {otherName.charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        <h1 className={`${fredoka.className} text-xl font-semibold text-[#0e3a61]`}>
          {otherName}
        </h1>
      </div>

      {loading && <p className="mt-6 text-sm text-[#0e3a61]/60">Loading...</p>}
      {!!err && <p className="mt-4 text-[13px] text-[#b8452f]">{err}</p>}

      {/* poruke */}
      {!loading && !err && (
        <div className="mt-5 min-h-0 flex-1 overflow-y-auto">
          <div className="space-y-2">
            {messages.map((m) => {
              const mine = myPetId && m.senderPetId === myPetId;
              return (
                <div
                  key={m.id}
                  className={`max-w-[78%] px-4 py-2.5 text-[15px] leading-snug ${
                    mine
                      ? "ml-auto rounded-[20px] rounded-br-md bg-[#f97d2b] text-white"
                      : "rounded-[20px] rounded-bl-md bg-white text-[#0e3a61]"
                  }`}
                >
                  {m.text}
                </div>
              );
            })}

            <div ref={bottomRef} />
          </div>
        </div>
      )}

      {/* unos poruke */}
      <div className="mt-3 flex shrink-0 items-center gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..."
          className="h-12 flex-1 rounded-full border border-[#0e3a61]/15 bg-white px-5 text-[15px] text-[#0e3a61] outline-none transition placeholder:text-[#0e3a61]/35 focus:border-[#fb8c46] focus:ring-2 focus:ring-[#fb8c46]/25"
          onKeyDown={(e) => {
            if (e.key === "Enter") send();
          }}
        />
        <button
          type="button"
          onClick={send}
          disabled={sending || !text.trim()}
          aria-label="Send"
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#f97d2b] text-white transition active:opacity-90 disabled:opacity-50"
        >
          <RiSendPlane2Fill size={20} />
        </button>
      </div>
    </main>
  );
}