export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import bcrypt from "bcrypt";

import { db } from "@/db";
import { user } from "@/db/schema";
import { AUTH_COOKIE, cookieOpts, signAuthToken } from "@/lib/auth";
import { normalizeEmail } from "@/lib/validation";
import { clientIp, rateLimit, resetRateLimit } from "@/lib/rate-limit";

const WRONG = "Wrong e-mail or password.";
const WINDOW_MS = 15 * 60 * 1000;

// laznu lozinku poredimo i kad e-mail ne postoji, da odgovor traje isto
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

function fail(error: string, status: number, headers?: Record<string, string>) {
  return NextResponse.json({ error }, { status, headers });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Invalid request.", 400);

  const email = normalizeEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) return fail("Enter your e-mail and password.", 400);

  // ograniÄenje pokusaja: po IP adresi i po e-mailu
  const emailKey = `login-email:${email}`;
  const ipLimit = rateLimit(`login-ip:${clientIp(req)}`, 30, WINDOW_MS);
  const emailLimit = rateLimit(emailKey, 5, WINDOW_MS);

  if (!ipLimit.ok || !emailLimit.ok) {
    const wait = Math.max(ipLimit.retryAfterSec, emailLimit.retryAfterSec);
    return fail(
      `Too many attempts. Try again in ${Math.ceil(wait / 60)} min.`,
      429,
      { "Retry-After": String(wait) }
    );
  }

  const [u] = await db
    .select({
      id: user.id,
      email: user.email,
      passHash: user.passHash,
      ime: user.ime,
      prezime: user.prezime,
      uloga: user.uloga,
    })
    .from(user)
    .where(sql`lower(${user.email}) = ${email}`)
    .limit(1);

  const ok = await bcrypt.compare(password, u?.passHash ?? DUMMY_HASH);
  if (!u || !ok) return fail(WRONG, 401);

  // uspesna prijava: brojac za ovaj e-mail krece iznova
  resetRateLimit(emailKey);

  const token = signAuthToken({
    id: u.id,
    email: u.email,
    ime: u.ime ?? undefined,
    prezime: u.prezime ?? undefined,
    uloga: u.uloga ?? undefined,
  });

  const res = NextResponse.json({
    id: u.id,
    email: u.email,
    ime: `${u.ime} ${u.prezime}`,
    uloga: u.uloga,
  });
  res.cookies.set(AUTH_COOKIE, token, cookieOpts());
  return res;
}