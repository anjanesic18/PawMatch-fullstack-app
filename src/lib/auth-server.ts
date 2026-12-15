import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import { AUTH_COOKIE, verifyAuthToken } from "@/lib/auth";

export type JwtUserClaims = {
  id: string;
  email: string;
  ime?: string;
  prezime?: string;
  uloga?: string;
};

const unauthorized = () =>
  NextResponse.json({ error: "Unauthorized" }, { status: 401 });

// =====================
// Provera da li je korisnik ulogovan
// =====================
export async function requireAuth(): Promise<
  | { ok: true; user: JwtUserClaims }
  | { ok: false; res: NextResponse }
> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE)?.value;
  if (!token) return { ok: false, res: unauthorized() };

  try {
    const claims = verifyAuthToken(token);

    // korisnik mora i dalje da postoji; uloga se uzima iz baze, ne iz tokena
    const [u] = await db
      .select({
        id: user.id,
        email: user.email,
        ime: user.ime,
        prezime: user.prezime,
        uloga: user.uloga,
      })
      .from(user)
      .where(eq(user.id, claims.id))
      .limit(1);

    if (!u) return { ok: false, res: unauthorized() };

    return {
      ok: true,
      user: {
        id: u.id,
        email: u.email,
        ime: u.ime,
        prezime: u.prezime,
        uloga: u.uloga,
      },
    };
  } catch {
    return { ok: false, res: unauthorized() };
  }
}

// =====================
// Provera da li je ADMIN
// =====================
export async function requireAdmin(): Promise<
  | { ok: true; user: JwtUserClaims }
  | { ok: false; res: NextResponse }
> {
  const auth = await requireAuth();
  if (!auth.ok) return auth;

  if (auth.user.uloga !== "admin") {
    return {
      ok: false,
      res: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return auth;
}