"use client";

import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";
import { buildFullPhone, loadRegisterDraft, saveRegisterDraft } from "@/lib/registerDraft";
import PhotoPicker from "@/components/PhotoPicker";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fredoka } from "next/font/google";
import {
  RiArrowDownSLine,
  RiArrowLeftLine,
  RiErrorWarningLine,
  RiEyeLine,
  RiEyeOffLine,
} from "@remixicon/react";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });

type Mode = "login" | "register";

/* Pozivni brojevi: dial = samo cifre (backend prima samo cifre) */
const COUNTRY_CODES = [
  { code: "RS", dial: "381" },
  { code: "BA", dial: "387" },
  { code: "HR", dial: "385" },
  { code: "ME", dial: "382" },
  { code: "MK", dial: "389" },
  { code: "SI", dial: "386" },
  { code: "AL", dial: "355" },
  { code: "BG", dial: "359" },
  { code: "RO", dial: "40" },
  { code: "HU", dial: "36" },
  { code: "GR", dial: "30" },
  { code: "AT", dial: "43" },
  { code: "DE", dial: "49" },
  { code: "CH", dial: "41" },
  { code: "IT", dial: "39" },
  { code: "FR", dial: "33" },
  { code: "GB", dial: "44" },
  { code: "US", dial: "1" },
];

/* ---------- stilovi (Tailwind klase) ---------- */
const inputCls =
  "h-12 w-full rounded-2xl border border-[#0e3a61]/15 bg-white px-4 text-[15px] text-[#0e3a61] " +
  "placeholder:text-[#0e3a61]/35 outline-none transition focus:border-[#fb8c46] focus:ring-2 focus:ring-[#fb8c46]/25 " +
  "autofill:shadow-[inset_0_0_0px_1000px_#ffffff] autofill:[-webkit-text-fill-color:#0e3a61]";

const labelCls = "mb-2 block text-[15px] font-medium text-[#0e3a61]/85";

/* Poruka o grešci pored polja: običan tekst, bez kutije */
function FieldError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-snug text-[#b8452f]">
      <RiErrorWarningLine size={14} className="mt-px shrink-0" />
      {children}
    </p>
  );
}

function Field({
  label,
  children,
  hint,
  error,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  error?: string;
}) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {children}
      {error ? (
        <FieldError>{error}</FieldError>
      ) : (
        hint && <p className="mt-1.5 text-[11px] text-[#0e3a61]/50">{hint}</p>
      )}
    </div>
  );
}

export default function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const isLogin = mode === "login";

  // shared
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);

  // register-only
  const [ime, setIme] = useState("");
  const [prezime, setPrezime] = useState("");
  const [password2, setPassword2] = useState("");
  const [showPwd2, setShowPwd2] = useState(false);
  const [prefix, setPrefix] = useState("381");
  const [brojTelefona, setBrojTelefona] = useState("");
  const [adresa, setAdresa] = useState("");
  const [slika, setSlika] = useState("");

  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<"" | "forgot" | "google">("");

  // poruke pored polja: pojavljuju se tek posle prvog klika na Continue
  const [submitted, setSubmitted] = useState(false);
  const [emailTaken, setEmailTaken] = useState(false);

  // Registracija: vrati ranije unete podatke (npr. posle povratka sa koraka 2)
  useEffect(() => {
    if (isLogin) return;
    const { draft, password: pwd } = loadRegisterDraft();
    if (draft) {
      setIme(draft.ime);
      setPrezime(draft.prezime);
      setEmail(draft.email);
      setPrefix(draft.prefix);
      setBrojTelefona(draft.brojTelefona);
      setAdresa(draft.adresa);
      setSlika(draft.slika ?? "");
    }
    if (pwd) {
      setPassword(pwd);
      setPassword2(pwd);
    }
  }, [isLogin]);

  const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";
  const buttonLabel = isLogin ? "Login" : "Continue";
  const switchHref = isLogin ? "/register" : "/login";
  const switchLeft = isLogin ? "Don't have an account? " : "Already have an account? ";
  const switchRight = isLogin ? "Sign up" : "Login";

  const canSubmit = useMemo(() => {
    if (isLogin) return email.trim() && password;
    if (!slika) return false;
    if (!ime.trim() || !prezime.trim()) return false;
    if (!email.trim() || !password || !password2) return false;
    if (password !== password2) return false;
    if (!brojTelefona.trim()) return false;
    return true;
  }, [isLogin, slika, ime, prezime, email, password, password2, brojTelefona]);

  /* Provera koraka 1: vraća poruku za svako polje koje nije u redu */
  function validateStep1(): Record<string, string> {
    const nameRegex = /^[A-Za-zÀ-ÖØ-öø-ÿČĆŽŠĐčćžšđ\s'-]{2,100}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

    const e: Record<string, string> = {};

    if (!slika) e.slika = "Please add a photo of yourself.";
    if (!nameRegex.test(ime.trim())) e.ime = "At least 2 letters, no numbers.";
    if (!nameRegex.test(prezime.trim())) e.prezime = "At least 2 letters, no numbers.";
    if (!emailRegex.test(email.trim())) e.email = "Please enter a valid e-mail address.";
    if (!passwordRegex.test(password))
      e.password =
        "At least 8 characters, with upper and lower case letters, a number and a symbol.";
    if (password !== password2) e.password2 = "Passwords don't match.";

    if (!/^\d+$/.test(brojTelefona.replace(/[\s-]/g, ""))) {
      e.phone = "Phone number can only contain digits.";
    } else if (!/^\d{6,15}$/.test(buildFullPhone(prefix, brojTelefona))) {
      e.phone = "Please enter a valid phone number.";
    }

    return e;
  }

  // poruke se računaju uživo, pa nestaju čim popraviš polje
  const fieldErrs: Record<string, string> =
    !isLogin && submitted ? validateStep1() : {};
  const emailError =
    fieldErrs.email ?? (emailTaken ? "An account with this e-mail already exists." : undefined);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErr("");

    // REGISTER, korak 1: provera, pa provera da email već ne postoji, pa čuvanje.
    // Nalog se pravi tek na kraju (korak 2).
    if (!isLogin) {
      setSubmitted(true);

      if (Object.keys(validateStep1()).length > 0) return;

      setLoading(true);
      try {
        const r = await fetch(
          `/api/auth/email-exists?email=${encodeURIComponent(email.trim())}`
        );
        if (r.ok) {
          const d = await r.json();
          if (d.exists) {
            setEmailTaken(true);
            return;
          }
        }
      } catch {
        // ako provera ne uspe (mreža), pustimo dalje; korak 2 ima svoju zaštitu
      } finally {
        setLoading(false);
      }

      saveRegisterDraft(
        {
          ime: ime.trim(),
          prezime: prezime.trim(),
          email: email.trim(),
          prefix,
          brojTelefona,
          adresa,
          slika,
        },
        password
      );
      router.push("/register/pet");
      return;
    }

    // LOGIN
    setLoading(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (!res.ok) {
        let message = "Greška pri autentifikaciji.";
        try {
          const data = await res.json();
          message = data?.error ?? message;
        } catch {}
        setErr(message);
        return;
      }

      router.refresh();
      router.push("/home");
    } finally {
      setLoading(false);
    }
  }

  /* Opšta greška (nije vezana za polje): običan tekst, bez kutije */
  const errorLine = err && (
    <p role="alert" className="flex items-start gap-1.5 text-[13px] leading-snug text-[#b8452f]">
      <RiErrorWarningLine size={15} className="mt-0.5 shrink-0" />
      {err}
    </p>
  );

  const submitBtn = (
    <button
      type="submit"
      disabled={loading || !canSubmit}
      className={`${fredoka.className} flex h-14 w-full items-center justify-center rounded-full bg-[#f97d2b] text-[17px] font-semibold text-white transition active:opacity-90 disabled:cursor-not-allowed disabled:opacity-50`}
    >
      {loading ? "Obrada..." : buttonLabel}
    </button>
  );

  const switchLine = (
    <p className="mt-6 text-center text-[13px] text-[#0e3a61]/60">
      {switchLeft}
      <Link href={switchHref} className="font-semibold text-[#f97d2b]">
        {switchRight}
      </Link>
    </p>
  );

  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-[#d6d3c4] sm:py-6">
      {/* okvir telefona (relative): u njemu se otvara prozor za izbor slike */}
      <div className="relative h-dvh w-full max-w-[402px] overflow-hidden sm:h-[874px] sm:rounded-[44px] sm:shadow-2xl">
        <main className="h-full overflow-y-auto bg-[#ebe9dd] [font-family:var(--font-geist-sans)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex min-h-full flex-col px-6 pb-8 pt-[calc(env(safe-area-inset-top)+20px)]">
            {/* Nazad: vraća na prethodnu stranicu, a ako nje nema, na welcome */}
            <button
              type="button"
              onClick={() => {
                if (window.history.length > 1) router.back();
                else router.push("/welcome");
              }}
              aria-label="Back"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#0e3a61]/25 text-[#0e3a61] transition active:opacity-70"
            >
              <RiArrowLeftLine size={20} />
            </button>

            {/* LOGIN: samo centriran logo kao naslov */}
            {isLogin && (
              <div className="relative mx-auto mt-14 aspect-[960/215] w-[86%] shrink-0 overflow-hidden">
                <img
                  src="/brand/plaviTransp.png"
                  alt="PawMatch"
                  className="absolute max-w-none"
                  style={{
                    width: `${(1200 / 960) * 100}%`,
                    left: `${(-120 / 960) * 100}%`,
                    top: `${(-250 / 215) * 100}%`,
                  }}
                />
              </div>
            )}

            {/* REGISTER: korak 1 od 2 (vlasnik), pa tek onda ljubimac */}
            {!isLogin && (
              <div className="mt-6">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-10 rounded-full bg-[#f97d2b]" />
                  <span className="h-1.5 w-10 rounded-full bg-[#0e3a61]/15" />
                  <span className="ml-1 text-[12px] text-[#0e3a61]/60">Step 1 of 2 · About you</span>
                </div>
                <h1 className={`${fredoka.className} mt-4 text-[28px] font-semibold leading-tight text-[#0e3a61]`}>
                  Tell us about you
                </h1>
                <p className="mt-2 text-[14px] leading-snug text-[#0e3a61]/60">
                  Next, you'll set up your pet's profile.
                </p>
              </div>
            )}

            {/* Forma: na loginu centrirana u slobodnom prostoru */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className={`flex flex-col gap-4 ${isLogin ? "flex-1 justify-center" : "mt-7"}`}
            >
              {/* Slika vlasnika (obavezna) */}
              {!isLogin && (
                <div className="mb-1 flex flex-col items-center">
                  <PhotoPicker
                    value={slika}
                    onChange={(url) => {
                      setSlika(url);
                      setErr("");
                    }}
                    onError={setErr}
                    capture="user"
                    sizeClass="h-28 w-28"
                    alt="You"
                    hint="A photo of you is required. It helps keep our community safe."
                  />
                  {fieldErrs.slika && <FieldError>{fieldErrs.slika}</FieldError>}
                </div>
              )}

              {!isLogin && (
                <div className="grid grid-cols-2 gap-3">
                  <Field label="First name" error={fieldErrs.ime}>
                    <input
                      value={ime}
                      onChange={(e) => setIme(e.target.value)}
                      placeholder="Your name"
                      className={inputCls}
                      required
                    />
                  </Field>
                  <Field label="Last name" error={fieldErrs.prezime}>
                    <input
                      value={prezime}
                      onChange={(e) => setPrezime(e.target.value)}
                      placeholder="Your last name"
                      className={inputCls}
                      required
                    />
                  </Field>
                </div>
              )}

              <Field label="E-mail address" error={emailError}>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailTaken(false);
                  }}
                  placeholder="Your e-mail address"
                  className={inputCls}
                  required
                />
              </Field>

              <Field label="Password" error={fieldErrs.password}>
                <div className="relative">
                  <input
                    type={showPwd ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Your password"
                    className={`${inputCls} pr-12`}
                    required
                    autoComplete={isLogin ? "current-password" : "new-password"}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((s) => !s)}
                    aria-label="Toggle password visibility"
                    className="absolute right-1 top-0 flex h-12 w-11 items-center justify-center text-[#0e3a61]/50"
                  >
                    {showPwd ? <RiEyeOffLine size={20} /> : <RiEyeLine size={20} />}
                  </button>
                </div>
              </Field>

              {!isLogin && (
                <>
                  {/* neslaganje lozinki se vidi odmah, bez čekanja na Continue */}
                  <Field
                    label="Re-enter password"
                    error={
                      password2 && password !== password2
                        ? "Passwords don't match."
                        : fieldErrs.password2
                    }
                  >
                    <div className="relative">
                      <input
                        type={showPwd2 ? "text" : "password"}
                        value={password2}
                        onChange={(e) => setPassword2(e.target.value)}
                        placeholder="Password"
                        className={`${inputCls} pr-12`}
                        required
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd2((s) => !s)}
                        aria-label="Toggle re-enter password visibility"
                        className="absolute right-1 top-0 flex h-12 w-11 items-center justify-center text-[#0e3a61]/50"
                      >
                        {showPwd2 ? <RiEyeOffLine size={20} /> : <RiEyeLine size={20} />}
                      </button>
                    </div>
                  </Field>

                  <Field label="Phone number" error={fieldErrs.phone}>
                    <div className="flex gap-2">
                      <div className="relative w-[112px] shrink-0">
                        <select
                          value={prefix}
                          onChange={(e) => setPrefix(e.target.value)}
                          aria-label="Country code"
                          className={`${inputCls} appearance-none pl-3 pr-8`}
                        >
                          {COUNTRY_CODES.map((c) => (
                            <option key={c.code} value={c.dial}>
                              {c.code} +{c.dial}
                            </option>
                          ))}
                        </select>
                        <RiArrowDownSLine
                          size={18}
                          className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[#0e3a61]/50"
                        />
                      </div>
                      <input
                        type="tel"
                        inputMode="tel"
                        value={brojTelefona}
                        onChange={(e) => setBrojTelefona(e.target.value)}
                        placeholder="60 000 00 00"
                        className={inputCls}
                        required
                      />
                    </div>
                  </Field>

                  <Field label="Location / Address" hint="We use this to show you on the map.">
                    <input
                      value={adresa}
                      onChange={(e) => setAdresa(e.target.value)}
                      placeholder="e.g. Knez Mihailova, Belgrade"
                      className={inputCls}
                      required={!isLogin}
                    />
                  </Field>
                </>
              )}

              {errorLine}

              <div className="mt-2">{submitBtn}</div>

              {isLogin && (
                <>
                  {/* Forgot password (funkcija kasnije) */}
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => setNotice("forgot")}
                      className="text-[12px] font-normal text-[#1f64b4] underline underline-offset-2"
                    >
                      Forgot your password?
                    </button>

                    {notice === "forgot" && (
                      <p className="mt-2 text-[12px] text-[#0e3a61]/60">
                        Password reset is coming soon.
                      </p>
                    )}
                  </div>

                  <div className="mt-2 flex items-center gap-3 text-[12px] text-[#0e3a61]/50">
                    <span className="h-px flex-1 bg-[#0e3a61]/15" />
                    or login with
                    <span className="h-px flex-1 bg-[#0e3a61]/15" />
                  </div>

                  <button
                    type="button"
                    onClick={() => setNotice("google")}
                    className={`${fredoka.className} flex h-14 w-full items-center justify-center gap-3 rounded-full border border-[#0e3a61]/15 bg-white text-[16px] font-semibold text-[#0e3a61] transition active:opacity-80`}
                  >
                    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
                      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
                      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
                    </svg>
                    Login with Google
                  </button>

                  {notice === "google" && (
                    <p className="text-center text-[12px] text-[#0e3a61]/60">
                      Google login is coming soon.
                    </p>
                  )}
                </>
              )}
            </form>

            {/* Link ka drugoj stranici: na loginu pri dnu */}
            <div className={isLogin ? "mt-auto pt-6" : ""}>{switchLine}</div>
          </div>
        </main>
      </div>
    </div>
  );
}