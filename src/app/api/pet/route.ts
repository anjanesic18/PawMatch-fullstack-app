export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { db } from "@/db";
import { pet, petImages } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { requireAuth } from "@/lib/auth-server";
import { isValidBirthDate, isValidImageDataUrl, str } from "@/lib/validation";

function bad(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

const PHOTO_ERROR = "Photo must be a JPEG, PNG or WebP image under about 1 MB.";

type PetInput = {
  ime?: string;
  opis?: string;
  vrsta?: string;
  pol?: string | null;
  grad?: string | null;
  datumRodjenja?: string | null;
  interesovanja?: string | null;
};

/**
 * Cita i proverava polja ljubimca.
 * requireAll = true  -> kreiranje (ime, opis i vrsta su obavezni)
 * requireAll = false -> izmena (proverava se samo ono sto je poslato)
 * Prazno opciono polje u izmeni znaci "obrisi" (upisuje se null).
 */
function readPetInput(
  body: any,
  requireAll: boolean
): { ok: true; data: PetInput } | { ok: false; error: string } {
  const data: PetInput = {};
  const fail = (error: string) => ({ ok: false as const, error });

  if (requireAll || "ime" in body) {
    const ime = str(body.ime);
    if (!ime) return fail("Pet's name is required.");
    if (ime.length > 100) return fail("Pet's name is too long (max 100 characters).");
    data.ime = ime;
  }

  if (requireAll || "opis" in body) {
    const opis = str(body.opis);
    if (!opis) return fail("Please write a short description.");
    if (opis.length > 300) return fail("Description is too long (max 300 characters).");
    data.opis = opis;
  }

  if (requireAll || "vrsta" in body) {
    const vrsta = str(body.vrsta);
    if (!["dog", "cat"].includes(vrsta)) return fail("Species must be dog or cat.");
    data.vrsta = vrsta;
  }

  if ("pol" in body) {
    const pol = str(body.pol);
    if (pol && !["male", "female"].includes(pol)) return fail("Sex must be male or female.");
    data.pol = pol || null;
  }

  if ("grad" in body) {
    const grad = str(body.grad);
    if (grad.length > 100) return fail("Location is too long (max 100 characters).");
    data.grad = grad || null;
  }

  if ("datumRodjenja" in body) {
    const d = str(body.datumRodjenja);
    if (d && !isValidBirthDate(d)) return fail("Enter a valid birth date.");
    data.datumRodjenja = d || null;
  }

  if ("interesovanja" in body) {
    const i = str(body.interesovanja);
    if (i.length > 255) return fail("Interests are too long (max 255 characters).");
    data.interesovanja = i || null;
  }

  return { ok: true, data };
}

// =====================
// GET my pet (with images)
// =====================
export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.res;

  const userId = auth.user.id;

  const [p] = await db.select().from(pet).where(eq(pet.vlasnikId, userId));
  if (!p) return NextResponse.json({ pet: null }, { status: 200 });

  const imgs = await db
    .select()
    .from(petImages)
    .where(eq(petImages.petId, p.id))
    .orderBy(asc(petImages.sortOrder));

  return NextResponse.json(
    { pet: { ...p, images: imgs.map((i) => i.url) } },
    { status: 200 }
  );
}

// =====================
// CREATE pet
// =====================
export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.res;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return bad("Invalid request.");

  const parsed = readPetInput(body, true);
  if (!parsed.ok) return bad(parsed.error);

  // prva slika (neobavezna): mora biti prava slika
  const images = Array.isArray(body.images) ? body.images : [];
  const firstUrl = images.length ? images[0] : null;
  if (firstUrl !== null && !isValidImageDataUrl(firstUrl)) return bad(PHOTO_ERROR);

  try {
    const created = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(pet)
        .values({
          vlasnikId: auth.user.id,
          ime: parsed.data.ime!,
          opis: parsed.data.opis!,
          vrsta: parsed.data.vrsta!,
          pol: parsed.data.pol ?? null,
          grad: parsed.data.grad ?? null,
          datumRodjenja: parsed.data.datumRodjenja ?? null,
          interesovanja: parsed.data.interesovanja ?? null,
        })
        .returning();

      if (firstUrl) {
        await tx.insert(petImages).values({
          petId: row.id,
          url: firstUrl,
          sortOrder: 1,
        });
      }

      return row;
    });

    return NextResponse.json({ pet: created }, { status: 201 });
  } catch (err: any) {
    if (err?.code === "23505") {
      return bad("You already have a pet profile.");
    }
    return bad("Couldn't create the pet profile.", 500);
  }
}

// =====================
// UPDATE my pet  (bez ID-a: menja se samo ljubimac ulogovanog korisnika)
// body: bilo koja polja ljubimca + opciono slika (data URL) koja postaje glavna
// =====================
export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.res;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return bad("Invalid request.");

  const parsed = readPetInput(body, false);
  if (!parsed.ok) return bad(parsed.error);

  const hasPhoto = body.slika !== undefined;
  if (hasPhoto && !isValidImageDataUrl(body.slika)) return bad(PHOTO_ERROR);

  const hasFields = Object.keys(parsed.data).length > 0;
  if (!hasFields && !hasPhoto) return bad("Nothing to update.");

  const [mine] = await db
    .select({ id: pet.id })
    .from(pet)
    .where(eq(pet.vlasnikId, auth.user.id));

  if (!mine) return bad("You don't have a pet profile yet.", 404);

  try {
    const updated = await db.transaction(async (tx) => {
      let row;

      if (hasFields) {
        [row] = await tx
          .update(pet)
          .set(parsed.data)
          .where(eq(pet.id, mine.id))
          .returning();
      } else {
        [row] = await tx.select().from(pet).where(eq(pet.id, mine.id));
      }

      if (hasPhoto) {
        const imgs = await tx
          .select({ id: petImages.id, sortOrder: petImages.sortOrder })
          .from(petImages)
          .where(eq(petImages.petId, mine.id))
          .orderBy(asc(petImages.sortOrder));

        // nova slika postaje prva, stara prva se brise
        const minOrder = imgs.length ? imgs[0].sortOrder : 1;
        await tx.insert(petImages).values({
          petId: mine.id,
          url: body.slika,
          sortOrder: minOrder - 1,
        });

        if (imgs[0]) {
          await tx.delete(petImages).where(eq(petImages.id, imgs[0].id));
        }
      }

      return row;
    });

    return NextResponse.json({ pet: updated });
  } catch {
    return bad("Couldn't save your changes.", 500);
  }
}