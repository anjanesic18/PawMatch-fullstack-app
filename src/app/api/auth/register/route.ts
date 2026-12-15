export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import bcrypt from "bcrypt";

import { db } from "@/db";
import { user } from "@/db/schema";
import { AUTH_COOKIE, cookieOpts, signAuthToken } from "@/lib/auth";
import {
  cleanPhone,
  emailRegex,
  nameRegex,
  normalizeEmail,
  passwordRegex,
  PASSWORD_RULE_MESSAGE,
  phoneRegex,
    str,
  isValidImageDataUrl,
} from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rate-limit";

function bad(error: string, status = 400, headers?: Record<string, string>) {
  return NextResponse.json({ error }, { status, headers });
}

export async function POST(req: Request) {
  // najvise 10 registracija po IP adresi na sat
  const lim = rateLimit(`register-ip:${clientIp(req)}`, 10, 60 * 60 * 1000);
  if (!lim.ok) {
    return bad("Too many attempts. Please try again later.", 429, {
      "Retry-After": String(lim.retryAfterSec),
    });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return bad("Invalid request.");

  const ime = str(body.ime);
  const prezime = str(body.prezime);
  const email = normalizeEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  const phone = cleanPhone(body.brojTelefona);

  if (!ime || !prezime || !email || !password || !phone) {
    return bad("All fields are required.");
  }
  if (!nameRegex.test(ime)) return bad("First name must have at least 2 letters and no numbers.");
  if (!nameRegex.test(prezime)) return bad("Last name must have at least 2 letters and no numbers.");
  if (!emailRegex.test(email) || email.length > 255) return bad("Enter a valid e-mail address.");
  if (!phoneRegex.test(phone)) return bad("Phone number must have 6-15 digits.");
  if (!passwordRegex.test(password)) return bad(PASSWORD_RULE_MESSAGE);

  
  // fotka vlasnika je obavezna (kasnije sluzi za verifikaciju)
  const slika = body.slika;
  if (!isValidImageDataUrl(slika)) {
    return bad("Please add a photo of yourself (JPEG, PNG or WebP, under about 1 MB).");
  }

  // lokacija je neobavezna, ali ako je poslata mora biti prava
  const lat = body.locationLat;
  const lon = body.locationLon;
  const hasLocation =
    typeof lat === "number" &&
    typeof lon === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180;

  const existing = await db
    .select({ id: user.id })
    .from(user)
    .where(sql`lower(${user.email}) = ${email}`)
    .limit(1);
  if (existing.length) return bad("An account with this e-mail already exists.");

  const passHash = await bcrypt.hash(password, 12);

  try {
    const [u] = await db
      .insert(user)
      .values({
        ime,
        prezime,
        email,
        passHash,
        brojTelefona: phone.replace(/^\+/, ""),
                slika,
        locationLat: hasLocation ? lat : null,
        locationLon: hasLocation ? lon : null,
        locationUpdatedAt: hasLocation ? new Date() : null,
      })
      .returning({
        id: user.id,
        ime: user.ime,
        prezime: user.prezime,
        email: user.email,
        uloga: user.uloga,
        createdAt: user.createdAt,
      });

    const token = signAuthToken({
      id: u.id,
      email: u.email,
      ime: u.ime,
      prezime: u.prezime,
      uloga: u.uloga,
    });

    const res = NextResponse.json(u);
    res.cookies.set(AUTH_COOKIE, token, cookieOpts());
    return res;
  } catch (err: any) {
    // dva zahteva u isto vreme sa istim e-mailom
    if (err?.code === "23505") {
      return bad("An account with this e-mail already exists.");
    }
    return bad("Couldn't create your account.", 500);
  }
}