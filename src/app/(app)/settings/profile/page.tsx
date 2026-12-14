"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Fredoka, Figtree } from "next/font/google";
import {
  RiArrowLeftLine,
  RiArrowDownSLine,
  RiErrorWarningLine,
  RiCheckLine,
} from "@remixicon/react";
import PhotoPicker from "@/components/PhotoPicker";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });
const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600"] });

type PetDto = {
  id: string;
  ime: string;
  opis: string;
  vrsta: "dog" | "cat" | string;
  datumRodjenja: string | null;
  pol: string | null;
  grad: string | null;
  interesovanja: string | null;
  images?: string[]; // kod tebe su stringovi
};

type ImageRow = { id: string; url: string; sortOrder: number };

const inputCls =
  "h-12 w-full rounded-2xl border border-[#0e3a61]/15 bg-white px-4 text-[15px] text-[#0e3a61] placeholder:text-[#0e3a61]/35 outline-none transition focus:border-[#fb8c46] focus:ring-2 focus:ring-[#fb8c46]/25";
const labelCls = "mb-2 block text-[15px] font-medium text-[#0e3a61]/85";

function firstImageUrl(images?: string[]) {
  const arr = Array.isArray(images) ? images : [];
  return arr[0] ?? "";
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {children}
    </div>
  );
}

function Select({
  value,
  onChange,
  children,
}: {
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls} appearance-none pr-10`}
      >
        {children}
      </select>
      <RiArrowDownSLine
        size={18}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#0e3a61]/50"
      />
    </div>
  );
}

export default function ProfileSettingsPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [okMsg, setOkMsg] = useState("");

  const [pet, setPet] = useState<PetDto | null>(null);

  const [ime, setIme] = useState("");
  const [opis, setOpis] = useState("");
  const [vrsta, setVrsta] = useState<"dog" | "cat">("dog");
  const [datumRodjenja, setDatumRodjenja] = useState("");
  const [pol, setPol] = useState("");
  const [grad, setGrad] = useState("");
  const [interesovanja, setInteresovanja] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  // slika koja je trenutno na serveru (da znamo da li je promenjena)
  const originalAvatar = useMemo(() => firstImageUrl(pet?.images), [pet]);

  const today = new Date().toISOString().slice(0, 10);

  async function load() {
    setLoading(true);
    setErr("");

    try {
      const res = await fetch("/api/pet", {
        credentials: "include",
        cache: "no-store",
      });

      const raw = await res.text();

      if (!res.ok) {
        setErr(`HTTP ${res.status} – ${raw.slice(0, 250)}`);
        return;
      }

      const data = JSON.parse(raw);
      const p: PetDto | null = data?.pet ?? null;

      if (!p?.id) {
        setErr("We couldn't find your pet's profile.");
        return;
      }

      setPet(p);

      setIme(p.ime ?? "");
      setOpis(p.opis ?? "");
      setVrsta(p.vrsta === "cat" ? "cat" : "dog");
      setDatumRodjenja(p.datumRodjenja ?? "");
      setPol(p.pol ?? "");
      setGrad(p.grad ?? "");
      setInteresovanja(p.interesovanja ?? "");
      setAvatarUrl(firstImageUrl(p.images));
    } catch (e: any) {
      setErr(e?.message ?? "Fetch error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const canSave = useMemo(() => {
    if (!pet) return false;
    if (!ime.trim()) return false;
    if (!opis.trim()) return false;
    if (!avatarUrl) return false;
    return true;
  }, [pet, ime, opis, avatarUrl]);

  // nova slika postaje prva, stara prva se briše
  async function replaceMainPhoto(petId: string, newUrl: string) {
    const listRes = await fetch(`/api/admin/pet/${petId}/images`, {
      credentials: "include",
      cache: "no-store",
    });
    const listJson = await listRes.json().catch(() => ({}));
    const imgs: ImageRow[] = Array.isArray(listJson?.images) ? listJson.images : [];

    const minOrder = imgs.length ? Math.min(...imgs.map((i) => i.sortOrder)) : 0;

    const addRes = await fetch(`/api/admin/pet/${petId}/images`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ url: newUrl, sortOrder: minOrder - 1 }),
    });
    if (!addRes.ok) throw new Error("Couldn't save the new photo.");

    // obriši staru glavnu sliku (prva u listi sortirana po sortOrder)
    if (imgs[0]) {
      await fetch(`/api/admin/pet/${petId}/images/${imgs[0].id}`, {
        method: "DELETE",
        credentials: "include",
      });
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!pet || saving) return;

    setSaving(true);
    setErr("");
    setOkMsg("");

    try {
      const res = await fetch(`/api/admin/pet/${pet.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ime,
          opis,
          vrsta,
          datumRodjenja,
          pol,
          grad,
          interesovanja,
        }),
      });

      if (!res.ok) {
        throw new Error("Couldn't save your changes.");
      }

      if (avatarUrl && avatarUrl !== originalAvatar) {
        await replaceMainPhoto(pet.id, avatarUrl);
      }

      setOkMsg("Saved");

      // učitaj novo stanje sa servera
      await load();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setSaving(false);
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
          About my pet
        </h1>
      </div>
      <p className="mt-3 text-[14px] text-[#0e3a61]/60">
        This is what other pawmates will see.
      </p>
    </>
  );

  if (loading && !pet) {
    return (
      <main className={frame}>
        {Header}
        <p className="mt-6 text-sm text-[#0e3a61]/60">Loading...</p>
      </main>
    );
  }

  if (!pet) {
    return (
      <main className={frame}>
        {Header}
        {!!err && (
          <p className="mt-6 flex items-start gap-1.5 text-[13px] text-[#b8452f]">
            <RiErrorWarningLine size={16} className="mt-0.5 shrink-0" />
            {err}
          </p>
        )}
      </main>
    );
  }

  return (
    <main className={frame}>
      {Header}

      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
        <div className="mb-1 flex justify-center">
          <PhotoPicker
            value={avatarUrl}
            onChange={(url) => {
              setAvatarUrl(url);
              setOkMsg("");
            }}
            onError={setErr}
            capture="environment"
            sizeClass="h-32 w-32"
            alt={ime || "Pet"}
          />
        </div>

        <Field label="Pet's name">
          <input
            value={ime}
            onChange={(e) => setIme(e.target.value)}
            className={inputCls}
          />
        </Field>

        <Field label="About">
          <textarea
            value={opis}
            onChange={(e) => setOpis(e.target.value)}
            maxLength={300}
            className="min-h-[100px] w-full rounded-2xl border border-[#0e3a61]/15 bg-white px-4 py-3 text-[15px] text-[#0e3a61] placeholder:text-[#0e3a61]/35 outline-none transition focus:border-[#fb8c46] focus:ring-2 focus:ring-[#fb8c46]/25"
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Species">
            <Select value={vrsta} onChange={(v) => setVrsta(v as "dog" | "cat")}>
              <option value="dog">Dog</option>
              <option value="cat">Cat</option>
            </Select>
          </Field>

          <Field label="Sex">
            <Select value={pol} onChange={setPol}>
              <option value="" disabled hidden>
                Choose
              </option>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </Select>
          </Field>
        </div>

        <Field label="Location">
          <input
            value={grad}
            onChange={(e) => setGrad(e.target.value)}
            className={inputCls}
          />
        </Field>

        <Field label="Birth date">
          <input
            type="date"
            max={today}
            value={datumRodjenja}
            onChange={(e) => setDatumRodjenja(e.target.value)}
            className={inputCls}
          />
        </Field>

        <Field label="Interests">
          <input
            value={interesovanja}
            onChange={(e) => setInteresovanja(e.target.value)}
            placeholder="e.g. Fetch, Long walks, Treats"
            className={inputCls}
          />
        </Field>

        {!!err && (
          <p className="flex items-start gap-1.5 text-[13px] leading-snug text-[#b8452f]">
            <RiErrorWarningLine size={15} className="mt-0.5 shrink-0" />
            {err}
          </p>
        )}
        {!!okMsg && (
          <p className="flex items-center gap-1.5 text-[13px] text-[#2f7d4f]">
            <RiCheckLine size={16} />
            {okMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={!canSave || saving}
          className={`${fredoka.className} mt-2 flex h-14 w-full items-center justify-center rounded-full bg-[#f97d2b] text-[17px] font-semibold text-white transition active:opacity-90 disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {saving ? "Saving..." : "Save"}
        </button>
      </form>
    </main>
  );
}