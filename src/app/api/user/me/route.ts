export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import bcrypt from "bcrypt";

import { db } from "@/db";
import { user } from "@/db/schema";
import { AUTH_COOKIE, cookieOpts, signAuthToken } from "@/lib/auth";
import { requireAuth } from "@/lib/auth-server";
import { deleteUserAccount } from "@/lib/delete-user";
import { rateLimit } from "@/lib/rate-limit";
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

const publicFields = {
  id: user.id,
  uloga: user.uloga,
  ime: user.ime,
  prezime: user.prezime,
  email: user.email,
  brojTelefona: user.brojTelefona,
    slika: user.slika,
  createdAt: user.createdAt,
};

function bad(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}


// moj podaci
export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.res;

  const [me] = await db
    .select(publicFields)
    .from(user)
    .where(eq(user.id, auth.user.id));

  if (!me) return bad("Unauthorized", 401);

  return NextResponse.json({ user: me });
}

//izmena podataka provera emaila i promena lozinke treba stara da bi se promenilo na novu
export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.res;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return bad("Invalid request.");

  const [current] = await db
    .select({
      id: user.id,
      email: user.email,
      passHash: user.passHash,
      uloga: user.uloga,
    })
    .from(user)
    .where(eq(user.id, auth.user.id));

  if (!current) return bad("Unauthorized", 401);

  const patch: Partial<{
    ime: string;
    prezime: string;
    brojTelefona: string;
    email: string;
    passHash: string;
        slika: string;
  }> = {};

 
  const ime = str(body.ime);
  if (ime) {
    if (!nameRegex.test(ime)) return bad("First name must have at least 2 letters and no numbers.");
    patch.ime = ime;
  }

  const prezime = str(body.prezime);
  if (prezime) {
    if (!nameRegex.test(prezime)) return bad("Last name must have at least 2 letters and no numbers.");
    patch.prezime = prezime;
  }

  const phone = cleanPhone(body.brojTelefona);
  if (phone) {
    if (!phoneRegex.test(phone)) return bad("Phone number must have 6-15 digits.");
      patch.brojTelefona = phone.replace(/^\+/, "");
  }

  if (body.slika !== undefined) {
    if (!isValidImageDataUrl(body.slika)) {
      return bad("Photo must be a JPEG, PNG or WebP image under about 1 MB.");
    }
    patch.slika = body.slika;
  }
  const newEmail = normalizeEmail(body.email); //funkcija iz lib/validation
  const emailChanged = !!newEmail && newEmail !== current.email.toLowerCase();

  if (emailChanged) {
    if (!emailRegex.test(newEmail)) return bad("Enter a valid e-mail address.");
    patch.email = newEmail;
  }

// nova lozinka
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  const newPassword2 = typeof body.newPassword2 === "string" ? body.newPassword2 : "";
  const passwordChanged = !!newPassword || !!newPassword2;

  if (passwordChanged) {
    if (newPassword !== newPassword2) return bad("The new passwords don't match.");
    if (!passwordRegex.test(newPassword)) return bad(PASSWORD_RULE_MESSAGE);
  }

  if (Object.keys(patch).length === 0 && !passwordChanged) {
    return bad("Nothing to update.");
  }

  // tr lozinka obavezna za email i lozinku
  if (emailChanged || passwordChanged) {
    const currentPassword =
      typeof body.currentPassword === "string" ? body.currentPassword : "";

    if (!currentPassword) {
      return bad("Enter your current password to change your e-mail or password.");
    }

    const ok = await bcrypt.compare(currentPassword, current.passHash);
    if (!ok) return bad("Your current password is incorrect.");
  }

  // zauzetost emaila
  if (emailChanged) {
    const taken = await db
      .select({ id: user.id })
      .from(user)
      .where(sql`lower(${user.email}) = ${newEmail}`)
      .limit(1);

    if (taken.length && taken[0].id !== current.id) {
      return bad("An account with this e-mail already exists.");
    }
  }

  if (passwordChanged) {
    patch.passHash = await bcrypt.hash(newPassword, 12);
  }

  try {
    const [updated] = await db
      .update(user)
      .set(patch)
      .where(eq(user.id, current.id))
      .returning(publicFields);

    // token sadrzi ime/e-mail, pa ga unosimo iznova
    const token = signAuthToken({
      id: updated.id,
      email: updated.email,
      ime: updated.ime,
      prezime: updated.prezime,
      uloga: updated.uloga,
    });

    const res = NextResponse.json({ user: updated });
    res.cookies.set(AUTH_COOKIE, token, cookieOpts());
    return res;
  } catch (err: any) {
    if (err?.code === "23505") {
      return bad("An account with this e-mail already exists.");
    }
    return bad("Couldn't update your details.", 500);
  }
  
}


// brisanje sopstvenog naloga (trazi lozinku)
export async function DELETE(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.res;

  // najvise 5 pokusaja na 15 minuta
  const lim = rateLimit(`delete-account:${auth.user.id}`, 5, 15 * 60 * 1000);
  if (!lim.ok) return bad("Too many attempts. Please try again later.", 429);

  const body = await req.json().catch(() => null);
  const currentPassword =
    typeof body?.currentPassword === "string" ? body.currentPassword : "";

  if (!currentPassword) {
    return bad("Enter your password to delete your account.");
  }

  // admin nalog se ne brise ovde (da ne ostanemo bez admina)
  if (auth.user.uloga === "admin") {
    return bad("Admin accounts can't be deleted here.", 403);
  }

  const [current] = await db
    .select({ passHash: user.passHash })
    .from(user)
    .where(eq(user.id, auth.user.id));

  if (!current) return bad("Unauthorized", 401);

  const ok = await bcrypt.compare(currentPassword, current.passHash);
  if (!ok) return bad("Your password is incorrect.");

  try {
    await deleteUserAccount(auth.user.id);
  } catch {
    return bad("Couldn't delete your account.", 500);
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, "", { ...cookieOpts(), maxAge: 0 });
  return res;
}