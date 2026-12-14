"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Fredoka, Figtree } from "next/font/google";
import PhotoPicker from "@/components/PhotoPicker";
import {
  RiArrowLeftLine,
  RiEyeLine,
  RiEyeOffLine,
  RiErrorWarningLine,
  RiCheckLine,
} from "@remixicon/react";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });
const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600"] });

type MeResponse = {
  user: {
    id: string;
    ime: string;
    prezime: string;
    email: string;
    uloga: string;
  };
};

const inputCls =
  "h-12 w-full rounded-2xl border border-[#0e3a61]/15 bg-white px-4 text-[15px] text-[#0e3a61] placeholder:text-[#0e3a61]/35 outline-none transition focus:border-[#fb8c46] focus:ring-2 focus:ring-[#fb8c46]/25";
const labelCls = "mb-2 block text-[15px] font-medium text-[#0e3a61]/85";

// uklanja razmake i crtice iz telefona
const cleanPhone = (s: string) => s.replace(/[\s-]/g, "");

export default function AccountSettingsForm() {
  const router = useRouter();

  const [loadingMe, setLoadingMe] = useState(true);

  const [ime, setIme] = useState("");
  const [prezime, setPrezime] = useState("");
  const [email, setEmail] = useState("");
  const [brojTelefona, setBrojTelefona] = useState("");
    const [slika, setSlika] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPassword2, setNewPassword2] = useState("");
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showNewPwd2, setShowNewPwd2] = useState(false);

  const [err, setErr] = useState("");
  const [okMsg, setOkMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // ====== PREFILL from /api/auth/me + user details ======
  useEffect(() => {
    async function load() {
      setLoadingMe(true);
      setErr("");

      // 1) auth + basic info
      const res = await fetch("/api/auth/me", { credentials: "include" });
      if (!res.ok) {
        router.push("/login");
        return;
      }
      const me: MeResponse = await res.json();

      // 2) detalji user-a (da dobijemo brojTelefona)
      const details = await fetch(`/api/admin/user/${me.user.id}`, {
        credentials: "include",
      }).then((r) => r.json());

      setIme(details?.user?.ime ?? me.user.ime ?? "");
      setPrezime(details?.user?.prezime ?? me.user.prezime ?? "");
      setEmail(details?.user?.email ?? me.user.email ?? "");
      setBrojTelefona(details?.user?.brojTelefona ?? "");
            setSlika(details?.user?.slika ?? "");

      setLoadingMe(false);
    }

    load();
  }, [router]);

  const canSubmit = useMemo(() => {
    if (!ime.trim() || !prezime.trim()) return false;
    if (!email.trim()) return false;
    if (!brojTelefona.trim()) return false;
    if (!/^\+?\d{6,15}$/.test(cleanPhone(brojTelefona.trim()))) return false;
    return true;
  }, [ime, prezime, email, brojTelefona]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    setOkMsg("");

    setLoading(true);
    try {
      // opet uzmi me (da dobijemo id sigurno)
      const meRes = await fetch("/api/auth/me", { credentials: "include" });
      if (!meRes.ok) {
        router.push("/login");
        return;
      }
      const me: MeResponse = await meRes.json();

      const payload: any = {
        ime: ime.trim(),
        prezime: prezime.trim(),
        email: email.trim(),
              brojTelefona: cleanPhone(brojTelefona.trim()),
        slika,
      };

      // lozinku šaljemo samo ako je korisnik uneo nešto
      if (newPassword.trim() || newPassword2.trim()) {
        if (newPassword !== newPassword2) {
          setErr("The new passwords don't match.");
          setLoading(false);
          return;
        }
        payload.newPassword = newPassword;
        payload.newPassword2 = newPassword2;
      }

      const res = await fetch(`/api/admin/user/${me.user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setErr(data?.error ?? "Couldn't update your details.");
        return;
      }

      setOkMsg("Saved");
      setNewPassword("");
      setNewPassword2("");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  const frame = `${figtree.className} px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-[110px]`;

  const Header = (
    <>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Back"
          className="grid h-10 w-10 place-items-center rounded-full border border-[#0e3a61]/20 text-[#0e3a61] transition active:opacity-70"
        >
          <RiArrowLeftLine size={20} />
        </button>
        <h1 className={`${fredoka.className} text-2xl font-semibold text-[#0e3a61]`}>
          About me
        </h1>
      </div>
      <p className="mt-3 text-[14px] text-[#0e3a61]/60">
        Your personal info. You can edit it anytime.
      </p>
    </>
  );

  if (loadingMe) {
    return (
      <main className={frame}>
        {Header}
        <p className="mt-6 text-sm text-[#0e3a61]/60">Loading...</p>
      </main>
    );
  }

  return (
    <main className={frame}>
      {Header}

           <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        <div className="mb-1 flex justify-center">
          <PhotoPicker
            value={slika}
            onChange={(url) => {
              setSlika(url);
              setOkMsg("");
            }}
            onError={setErr}
            capture="user"
            sizeClass="h-28 w-28"
            alt="You"
            hint="Add a photo of yourself. It helps keep our community safe."
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>First name</label>
            <input
              value={ime}
              onChange={(e) => setIme(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Last name</label>
            <input
              value={prezime}
              onChange={(e) => setPrezime(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>E-mail address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Phone number</label>
          <input
            type="tel"
            value={brojTelefona}
            onChange={(e) => setBrojTelefona(e.target.value)}
            placeholder="+381 60 123 4567"
            className={inputCls}
          />
        </div>

        <div className="mt-2">
          <label className={labelCls}>New password</label>
          <div className="relative">
            <input
              type={showNewPwd ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password"
              className={`${inputCls} pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowNewPwd((s) => !s)}
              aria-label="Toggle password visibility"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#0e3a61]/50"
            >
              {showNewPwd ? <RiEyeOffLine size={20} /> : <RiEyeLine size={20} />}
            </button>
          </div>
        </div>

        <div>
          <label className={labelCls}>Re-enter new password</label>
          <div className="relative">
            <input
              type={showNewPwd2 ? "text" : "password"}
              value={newPassword2}
              onChange={(e) => setNewPassword2(e.target.value)}
              placeholder="Re-enter new password"
              className={`${inputCls} pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowNewPwd2((s) => !s)}
              aria-label="Toggle password visibility"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#0e3a61]/50"
            >
              {showNewPwd2 ? <RiEyeOffLine size={20} /> : <RiEyeLine size={20} />}
            </button>
          </div>
          <p className="mt-2 text-[12px] text-[#0e3a61]/50">
            Leave both empty to keep your current password.
          </p>
        </div>

        {err && (
          <p className="flex items-center gap-1.5 text-[13px] text-[#b8452f]">
            <RiErrorWarningLine size={16} />
            {err}
          </p>
        )}
        {okMsg && (
          <p className="flex items-center gap-1.5 text-[13px] text-[#2f7d4f]">
            <RiCheckLine size={16} />
            {okMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || !canSubmit}
          className={`${fredoka.className} mt-2 flex h-14 w-full items-center justify-center rounded-full bg-[#f97d2b] text-[17px] font-semibold text-white transition active:opacity-90 disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {loading ? "Saving..." : "Save"}
        </button>
      </form>
    </main>
  );
}