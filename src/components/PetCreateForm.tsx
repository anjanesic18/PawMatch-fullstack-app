"use client";

import { ChangeEvent, FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  buildFullPhone,
  clearRegistration,
  isAccountCreated,
  loadPetDraft,
  loadRegisterDraft,
  markAccountCreated,
  savePetDraft,
} from "@/lib/registerDraft";
import { useRouter } from "next/navigation";
import { Fredoka } from "next/font/google";
import {
  RiArrowDownSLine,
  RiArrowLeftLine,
  RiCameraLine,
  RiErrorWarningLine,
  RiImageLine,
} from "@remixicon/react";
import { uploadPhoto } from "@/lib/uploadPhoto";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });

/* ---------- stilovi ---------- */
const inputCls =
  "h-12 w-full rounded-2xl border border-[#0e3a61]/15 bg-white px-4 text-[15px] text-[#0e3a61] " +
  "placeholder:text-[#0e3a61]/35 outline-none transition focus:border-[#fb8c46] focus:ring-2 focus:ring-[#fb8c46]/25";

const labelCls = "mb-2 block text-[15px] font-medium text-[#0e3a61]/85";

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {children}
      {hint && <p className="mt-1.5 text-[11px] text-[#0e3a61]/50">{hint}</p>}
    </div>
  );
}

/* Padajuće polje, isto kao ostala polja */
function Select<T extends string>({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: T | "";
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  placeholder: string;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className={`${inputCls} appearance-none pr-10`}
        style={value === "" ? { color: "rgba(14, 58, 97, 0.35)" } : undefined}
        required
      >
        <option value="" disabled hidden>
          {placeholder}
        </option>
        {options.map((o) => (
          <option key={o.value} value={o.value} className="text-[#0e3a61]">
            {o.label}
          </option>
        ))}
      </select>
      <RiArrowDownSLine
        size={20}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#0e3a61]/50"
      />
    </div>
  );
}

async function getCoords(address: string) {
  if (!address.trim()) return null;
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        address
      )}&limit=1&countrycodes=rs`
    );
    const data = await res.json();
    if (data && data.length > 0) {
      return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
    }
    return null;
  } catch {
    return null;
  }
}

export default function PetCreateForm() {
  const router = useRouter();

  const [ime, setIme] = useState("");
  const [opis, setOpis] = useState("");
   const [vrsta, setVrsta] = useState<"dog" | "cat" | "">("");
  const [pol, setPol] = useState<"male" | "female" | "">("");
  const [grad, setGrad] = useState("Belgrade");
  const [datumRodjenja, setDatumRodjenja] = useState("");
  const [interesovanja, setInteresovanja] = useState("");

  const [imageUrl, setImageUrl] = useState("");
  const [photoLoading, setPhotoLoading] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const libraryRef = useRef<HTMLInputElement>(null);
    const finishedRef = useRef(false); // posle uspešnog završetka zaštita se ne sme ponovo pokrenuti

  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const [regFailed, setRegFailed] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Zaštita: ako nema podataka iz koraka 1 i niko nije ulogovan, vrati na korak 1
  useEffect(() => {
      (async () => {
      if (finishedRef.current) return;
      if (isAccountCreated()) return;
      // ...ostalo ostaje isto
      const { draft, password } = loadRegisterDraft();
      if (draft && password) return;
      const me = await fetch("/api/auth/me", { credentials: "include" }).catch(() => null);
      if (me?.ok) {
        markAccountCreated(); // već ulogovan korisnik kome fali samo ljubimac
        return;
      }
      router.replace("/register");
    })();
  }, [router]);

  // Vrati unete podatke o ljubimcu (ako se korisnik vratio unazad)
  useEffect(() => {
    const d = loadPetDraft();
    if (d) {
      setIme(d.ime);
      setOpis(d.opis);
      setVrsta(d.vrsta);
      setPol(d.pol);
      setGrad(d.grad);
      setDatumRodjenja(d.datumRodjenja);
      setInteresovanja(d.interesovanja);
      setImageUrl(d.imageUrl);
    }
    setHydrated(true);
  }, []);

  // Čuvaj podatke o ljubimcu dok korisnik kuca
  useEffect(() => {
    if (!hydrated) return;
    savePetDraft({ ime, opis, vrsta, pol, grad, datumRodjenja, interesovanja, imageUrl });
  }, [hydrated, ime, opis, vrsta, pol, grad, datumRodjenja, interesovanja, imageUrl]);

  const today = new Date().toISOString().slice(0, 10);

   const canSubmit = useMemo(() => {
    return ime.trim() && opis.trim() && vrsta && pol && imageUrl && !photoLoading;
  }, [ime, opis, vrsta, pol, imageUrl, photoLoading]);

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // da se ista slika može izabrati ponovo
    if (!file) return;

    setErr("");
    setSheetOpen(false);
    setPhotoLoading(true);
    try {
      const url = await uploadPhoto(file);
      setImageUrl(url);
    } catch (e: any) {
      setErr(e?.message ?? "Slika se ne može učitati.");
    } finally {
      setPhotoLoading(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    setRegFailed(false);
    setLoading(true);

    try {
      // 1) nalog vlasnika (ako već nije napravljen)
      if (!isAccountCreated()) {
        const { draft, password } = loadRegisterDraft();
        if (!draft || !password) {
          router.push("/register");
          return;
        }

        let lat: number | null = null;
        let lon: number | null = null;
        if (draft.adresa.trim()) {
          const c = await getCoords(draft.adresa);
          if (c) {
            lat = c.lat;
            lon = c.lon;
          }
        }

        const regRes = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            ime: draft.ime,
            prezime: draft.prezime,
            email: draft.email,
            password,
            brojTelefona: buildFullPhone(draft.prefix, draft.brojTelefona),
            locationLat: lat,
            locationLon: lon,
                        slika: draft.slika,
          }),
        });

        if (!regRes.ok) {
          const d = await regRes.json().catch(() => ({}));
          setErr(d?.error ?? "Registration failed.");
          setRegFailed(true);
          return;
        }
        markAccountCreated();
      }

      // 2) ljubimac
      const res = await fetch("/api/pet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ime: ime.trim(),
          opis: opis.trim(),
          vrsta,
          pol,
          grad: grad.trim(),
          datumRodjenja: datumRodjenja.trim(),
          interesovanja: interesovanja.trim(),
          images: imageUrl ? [imageUrl] : [],
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data?.error ?? "Greška pri kreiranju ljubimca.");
        return;
      }

            finishedRef.current = true;
      clearRegistration();
      window.location.assign("/home");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-[#d6d3c4] sm:py-6">
      <main className="relative h-dvh w-full max-w-[402px] overflow-hidden bg-[#ebe9dd] [font-family:var(--font-geist-sans)] sm:h-[874px] sm:rounded-[44px] sm:shadow-2xl">
        {/* Skrolujući deo */}
        <div className="h-full overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex min-h-full flex-col px-6 pb-8 pt-[calc(env(safe-area-inset-top)+20px)]">
            {/* Nazad */}
            <button
              type="button"
              onClick={() => {
                if (window.history.length > 1) router.back();
                else router.push("/register");
              }}
              aria-label="Back"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#0e3a61]/25 text-[#0e3a61] transition active:opacity-70"
            >
              <RiArrowLeftLine size={20} />
            </button>

            {/* Korak 2 od 2 */}
            <div className="mt-6">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-10 rounded-full bg-[#f97d2b]" />
                <span className="h-1.5 w-10 rounded-full bg-[#f97d2b]" />
                <span className="ml-1 text-[12px] text-[#0e3a61]/60">Step 2 of 2 · Your pet</span>
              </div>
              <h1 className={`${fredoka.className} mt-4 text-[28px] font-semibold leading-tight text-[#0e3a61]`}>
                Tell us about your pet
              </h1>
              <p className="mt-2 text-[14px] leading-snug text-[#0e3a61]/60">
                This is what other pawmates will see.
              </p>
            </div>

            {/* Fotografija */}
            <div className="mt-7 flex justify-center">
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                aria-label="Add photo"
                className="relative h-36 w-36 overflow-hidden rounded-full border-2 border-dashed border-[#0e3a61]/25 bg-white transition active:opacity-80"
                style={imageUrl ? { borderStyle: "solid", borderColor: "#f97d2b" } : undefined}
              >
                {imageUrl ? (
                  <img src={imageUrl} alt="Pet" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-[#0e3a61]/60">
                    <RiCameraLine size={30} />
                    <span className="text-[13px] font-medium">
                      {photoLoading ? "Loading..." : "Add photo"}
                    </span>
                  </span>
                )}
              </button>
            </div>

            {imageUrl ? (
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                className="mx-auto mt-3 text-[13px] font-medium text-[#1f64b4]"
              >
                Change photo
              </button>
            ) : (
              <p className="mt-3 text-center text-[12px] text-[#0e3a61]/50">
                A photo of your pet is required
              </p>
            )}

            {/* Forma */}
            <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-4">
              <Field label="Pet's name">
                <input
                  value={ime}
                  onChange={(e) => setIme(e.target.value)}
                  placeholder="eg. Tobby"
                  className={inputCls}
                  required
                />
              </Field>

                           <div className="grid grid-cols-2 gap-3">
                <Field label="Species">
                  <Select
                    value={vrsta}
                    onChange={setVrsta}
                    placeholder="Choose"
                    options={[
                      { value: "dog", label: "Dog" },
                      { value: "cat", label: "Cat" },
                    ]}
                  />
                </Field>
                <Field label="Sex">
                  <Select
                    value={pol}
                    onChange={setPol}
                    placeholder="Choose"
                    options={[
                      { value: "male", label: "Male" },
                      { value: "female", label: "Female" },
                    ]}
                  />
                </Field>
              </div>
              <Field label="About your pet">
                <textarea
                  value={opis}
                  onChange={(e) => setOpis(e.target.value)}
                  placeholder="A short bio"
                  rows={3}
                  maxLength={300}
                  className={`${inputCls} h-auto resize-none py-3 leading-snug`}
                  required
                />
              </Field>

              <Field label="Location">
                <input
                  value={grad}
                  onChange={(e) => setGrad(e.target.value)}
                  placeholder="eg. Belgrade"
                  className={inputCls}
                />
              </Field>

              <Field label="Birth date" hint="Optional">
                <input
                  type="date"
                  value={datumRodjenja}
                  max={today}
                  onChange={(e) => setDatumRodjenja(e.target.value)}
                  className={inputCls}
                />
              </Field>

              <Field label="Interests" hint="Separate with commas">
                <input
                  value={interesovanja}
                  onChange={(e) => setInteresovanja(e.target.value)}
                  placeholder="eg. Walking in park, eating, sleeping"
                  className={inputCls}
                />
              </Field>

              {err && (
                <p role="alert" className="flex items-start gap-1.5 text-[13px] leading-snug text-[#b8452f]">
                  <RiErrorWarningLine size={15} className="mt-0.5 shrink-0" />
                  {err}
                </p>
              )}

              {regFailed && (
                <button
                  type="button"
                  onClick={() => router.push("/register")}
                  className="self-start text-[13px] font-medium text-[#1f64b4] underline underline-offset-2"
                >
                  Edit my details
                </button>
              )}

              <button
                type="submit"
                disabled={loading || !canSubmit}
                className={`${fredoka.className} mt-2 flex h-14 w-full items-center justify-center rounded-full bg-[#f97d2b] text-[17px] font-semibold text-white transition active:opacity-90 disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {loading ? "Saving..." : "Finish"}
              </button>
            </form>
          </div>
        </div>

        {/* Skriveni izbori fajla: kamera i biblioteka */}
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={onPick}
        />
        <input
          ref={libraryRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onPick}
        />

        {/* Dno ekrana: Take photo / Choose from library */}
        {sheetOpen && (
          <div
            className="absolute inset-0 z-40 flex items-end bg-black/40"
            onClick={() => setSheetOpen(false)}
          >
            <div
              className="w-full rounded-t-3xl bg-[#ebe9dd] px-6 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#0e3a61]/20" />
              <p className={`${fredoka.className} mb-3 text-[18px] font-semibold text-[#0e3a61]`}>
                Add a photo
              </p>

              <button
                type="button"
                onClick={() => cameraRef.current?.click()}
                className="flex h-14 w-full items-center gap-3 rounded-2xl bg-white px-4 text-[15px] font-medium text-[#0e3a61] transition active:opacity-80"
              >
                <RiCameraLine size={22} /> Take photo
              </button>
              <button
                type="button"
                onClick={() => libraryRef.current?.click()}
                className="mt-2 flex h-14 w-full items-center gap-3 rounded-2xl bg-white px-4 text-[15px] font-medium text-[#0e3a61] transition active:opacity-80"
              >
                <RiImageLine size={22} /> Choose from library
              </button>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="mt-3 h-12 w-full text-[15px] font-medium text-[#0e3a61]/60"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}