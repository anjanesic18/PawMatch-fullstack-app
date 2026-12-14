"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Fredoka, Figtree } from "next/font/google";
import {
  RiUserLine,
  RiFileTextLine,
  RiShieldUserLine,
  RiDeleteBinLine,
  RiArrowRightSLine,
  RiLogoutBoxRLine,
} from "@remixicon/react";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });
const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600"] });

// šapa (Remix nema šapu, pa je crtamo sami)
function PawIcon({ size = 24, className }: { size?: number | string; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <ellipse cx="5.5" cy="11" rx="1.7" ry="2.2" />
      <ellipse cx="9.2" cy="6.8" rx="1.8" ry="2.4" />
      <ellipse cx="14.8" cy="6.8" rx="1.8" ry="2.4" />
      <ellipse cx="18.5" cy="11" rx="1.7" ry="2.2" />
      <path d="M12 11.5c-2.6 0-5.6 3-5.6 5.6 0 1.7 1.2 2.4 2.7 2.4 1 0 1.9-.5 2.9-.5s1.9.5 2.9.5c1.5 0 2.7-.7 2.7-2.4 0-2.6-3-5.6-5.6-5.6Z" />
    </svg>
  );
}

type MeResponse = {
  user: {
    id: string;
    ime: string;
    prezime: string;
    email: string;
    uloga: string;
  };
};

export default function SettingsPage() {
  const router = useRouter();
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [uloga, setUloga] = useState<string>("");

  useEffect(() => {
    async function loadMe() {
      const res = await fetch("/api/auth/me", { credentials: "include" });

      if (!res.ok) {
        router.push("/login");
        return;
      }

      const data: MeResponse = await res.json();
      setName(`${data.user.ime} ${data.user.prezime}`);
      setEmail(data.user.email);
      setUloga(data.user.uloga);
    }

    loadMe();
  }, [router]);

  async function logout() {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    });

    window.location.replace("/welcome");
  }

  return (
    <main
      className={`${figtree.className} px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-[96px]`}
    >
      <h1 className={`${fredoka.className} text-2xl font-semibold text-[#0e3a61]`}>
        Settings
      </h1>

      {/* korisnik */}
      <div className="mt-5 flex items-center gap-4">
        <div
          className={`${fredoka.className} grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[#f97d2b]/15 text-2xl font-semibold text-[#f97d2b]`}
        >
          {name ? name.charAt(0).toUpperCase() : ""}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[18px] font-semibold text-[#0e3a61]">
            {name || "Loading..."}
          </p>
          <p className="truncate text-[14px] text-[#0e3a61]/60">{email}</p>
        </div>
      </div>

      {/* opcije: ravni redovi na pozadini, bez bele kartice */}
      <div className="mt-6 divide-y divide-[#0e3a61]/10 border-y border-[#0e3a61]/10">
        <Row label="About me" href="/settings/account" Icon={RiUserLine} />
        <Row label="About my pet" href="/settings/profile" Icon={PawIcon} />
        <Row label="Terms and Conditions" href="/terms" Icon={RiFileTextLine} />

        {uloga === "admin" && (
          <Row label="Admin panel – Users" href="/admin/users" Icon={RiShieldUserLine} />
        )}

        <Row label="Delete Account" href="#" Icon={RiDeleteBinLine} danger />
      </div>

      <button
        type="button"
        onClick={logout}
        className={`${fredoka.className} mt-8 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#0e3a61] text-[17px] font-semibold text-white transition active:opacity-90`}
      >
        <RiLogoutBoxRLine size={20} />
        Log out
      </button>
    </main>
  );
}

function Row({
  label,
  href,
  Icon,
  danger,
}: {
  label: string;
  href: string;
  Icon: typeof RiUserLine;
  danger?: boolean;
}) {
  return (
    <Link
      href={href}
      className={[
        "flex items-center gap-3.5 py-4 text-[16px] transition active:opacity-70",
        danger ? "text-[#b8452f]" : "text-[#0e3a61]",
      ].join(" ")}
    >
      <Icon size={22} className={danger ? "text-[#b8452f]" : "text-[#0e3a61]/60"} />
      <span className="flex-1">{label}</span>
      <RiArrowRightSLine size={20} className="text-[#0e3a61]/35" />
    </Link>
  );
}