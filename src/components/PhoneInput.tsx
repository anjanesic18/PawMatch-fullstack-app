"use client";

import { useEffect, useRef, useState } from "react";
import { RiArrowDownSLine } from "@remixicon/react";

// pozivni broj
export const COUNTRY_CODES = [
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

const DEFAULT_DIAL = "381";

const digitsOnly = (s: string) => s.replace(/\D/g, "");

/* 381603430100 +381 60 343 0100 0603430100 */
export function splitPhone(value: string): { dial: string; rest: string } {
  const s = value.replace(/[\s-]/g, "").replace(/^\+/, "");
  if (!s) return { dial: DEFAULT_DIAL, rest: "" };

  // broj bez pozivnog 
  if (s.startsWith("0")) return { dial: DEFAULT_DIAL, rest: s.replace(/^0+/, "") };

  const match = [...COUNTRY_CODES]
    .sort((a, b) => b.dial.length - a.dial.length)
    .find((c) => s.startsWith(c.dial));

  if (match) return { dial: match.dial, rest: s.slice(match.dial.length) };
  return { dial: DEFAULT_DIAL, rest: s };
}

/* pozivni + ostatak -> samo cifre (bez vodece nule u ostatku); prazan ostatak = "" */
export function joinPhone(dial: string, rest: string) {
  const digits = digitsOnly(rest).replace(/^0+/, "");
  return digits ? dial + digits : "";
}

export function normalizePhone(value: string) {
  const { dial, rest } = splitPhone(value);
  return joinPhone(dial, rest);
}

const inputCls =
  "h-12 w-full rounded-2xl border border-[#0e3a61]/15 bg-white px-4 text-[15px] text-[#0e3a61] placeholder:text-[#0e3a61]/35 outline-none transition focus:border-[#fb8c46] focus:ring-2 focus:ring-[#fb8c46]/25";

type Props = {
  value: string; // pun broj, samo cifre (npr. 381603430100)
  onChange: (full: string) => void;
  placeholder?: string;
};

export default function PhoneInput({
  value,
  onChange,
  placeholder = "60 000 00 00",
}: Props) {
  const init = splitPhone(value);
  const [dial, setDial] = useState(init.dial);
  const [rest, setRest] = useState(init.rest);
  const last = useRef(joinPhone(init.dial, init.rest));

  // osvezavanje polja
  useEffect(() => {
    if (value !== last.current) {
      const p = splitPhone(value);
      setDial(p.dial);
      setRest(p.rest);
      last.current = value;
    }
  }, [value]);

  function emit(d: string, r: string) {
    const full = joinPhone(d, r);
    last.current = full;
    onChange(full);
  }

  return (
    <div className="flex gap-2">
      <div className="relative w-[112px] shrink-0">
        <select
          value={dial}
          onChange={(e) => {
            setDial(e.target.value);
            emit(e.target.value, rest);
          }}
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
        value={rest}
        onChange={(e) => {
          const r = e.target.value.replace(/[^\d\s-]/g, "");
          setRest(r);
          emit(dial, r);
        }}
        placeholder={placeholder}
        className={inputCls}
      />
    </div>
  );
}