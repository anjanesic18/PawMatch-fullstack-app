export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { pet, petImages } from "@/db/schema";
import { requireAuth } from "@/lib/auth-server";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET /api/pet/:id
 * Vraca 1 ljubimca + slike (samo za ulogovane)
 */
export async function GET(
  _: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.res;

  const { id } = await ctx.params;
  const petId = typeof id === "string" ? id.trim() : "";

  // los ID ne sme da stigne do baze (to bi bila greska 500)
  if (!UUID_RE.test(petId)) {
    return NextResponse.json(
      { success: false, error: "NOT_FOUND" },
      { status: 404 }
    );
  }

  const [p] = await db
    .select({
      id: pet.id,
      ime: pet.ime,
      opis: pet.opis,
      vrsta: pet.vrsta,
      datumRodjenja: pet.datumRodjenja,
      pol: pet.pol,
      grad: pet.grad,
      interesovanja: pet.interesovanja,
    })
    .from(pet)
    .where(eq(pet.id, petId));

  if (!p) {
    return NextResponse.json(
      { success: false, error: "NOT_FOUND" },
      { status: 404 }
    );
  }

  const images = await db
    .select({
      id: petImages.id,
      petId: petImages.petId,
      url: petImages.url,
      sortOrder: petImages.sortOrder,
    })
    .from(petImages)
    .where(eq(petImages.petId, petId))
    .orderBy(asc(petImages.sortOrder));

  return NextResponse.json({ success: true, pet: { ...p, images } });
}