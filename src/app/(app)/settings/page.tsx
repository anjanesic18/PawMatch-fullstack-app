"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Fredoka, Figtree } from "next/font/google";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";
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
    const [showDelete, setShowDelete] = useState(false);
  const [delPwd, setDelPwd] = useState("");
  const [delErr, setDelErr] = useState("");
  const [deleting, setDeleting] = useState(false);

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

    function closeDelete() {
    setShowDelete(false);
    setDelPwd("");
    setDelErr("");
  }

  async function deleteAccount() {
    if (!delPwd) {
      setDelErr("Enter your password to continue.");
      return;
    }

    setDeleting(true);
    setDelErr("");
    try {
      const res = await fetch("/api/user/me", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ currentPassword: delPwd }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setDelErr(data?.error ?? "Couldn't delete your account.");
        return;
      }

      window.location.replace("/welcome");
    } catch {
      setDelErr("Couldn't delete your account.");
    } finally {
      setDeleting(false);
    }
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

              <button
          type="button"
          onClick={() => setShowDelete(true)}
          className="flex w-full items-center gap-3.5 py-4 text-left text-[16px] text-[#b8452f] transition active:opacity-70"
        >
          <RiDeleteBinLine size={22} className="text-[#b8452f]" />
          <span className="flex-1">Delete Account</span>
          <RiArrowRightSLine size={20} className="text-[#0e3a61]/35" />
        </button>
      </div>

      <button
        type="button"
        onClick={logout}
        className={`${fredoka.className} mt-8 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#0e3a61] text-[17px] font-semibold text-white transition active:opacity-90`}
      >
        <RiLogoutBoxRLine size={20} />
        Log out
      </button>
      
      <ConfirmDeleteModal
        open={showDelete}
        title="Delete your account"
        description="This permanently deletes your profile, your pet, your matches and your messages. Enter your password to confirm."
        confirmLabel="Delete my account"
        loadingLabel="Deleting..."
        loading={deleting}
        onCancel={closeDelete}
        onConfirm={deleteAccount}
      >
        <input
          type="password"
          value={delPwd}
          onChange={(e) => setDelPwd(e.target.value)}
          placeholder="Password"
          autoComplete="current-password"
          className="mt-4 h-12 w-full rounded-2xl border border-[#0e3a61]/15 bg-white px-4 text-[15px] text-[#0e3a61] placeholder:text-[#0e3a61]/35 outline-none transition focus:border-[#fb8c46] focus:ring-2 focus:ring-[#fb8c46]/25"
        />
        {delErr && <p className="mt-2 text-[13px] text-[#b8452f]">{delErr}</p>}
      </ConfirmDeleteModal>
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