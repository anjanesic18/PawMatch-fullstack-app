export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { and, eq, ne, inArray, notInArray, or } from "drizzle-orm";

import { db } from "@/db";
import { pet, petImages, swipes, matches } from "@/db/schema";
import { requireAuth } from "@/lib/auth-server";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.res;

  const userId = auth.user.id;

  // 1 korisnik = 1 ljubimac (uzmi mog)
  const [myPet] = await db
    .select({ id: pet.id })
    .from(pet)
    .where(eq(pet.vlasnikId, userId));

  if (!myPet) {
    return NextResponse.json({ pets: [] }, { status: 200 });
  }

  const myPetId = myPet.id;

  // A) ljubimci koje sam vec lajkovala
  const swipedRows = await db
    .select({ toPetId: swipes.toPetId })
    .from(swipes)
    .where(and(eq(swipes.fromPetId, myPetId), eq(swipes.type, "like")));

  const swipedToIds = Array.from(new Set(swipedRows.map((s) => s.toPetId)));

  // B) ljubimci sa kojima vec imam match
  const myMatches = await db
    .select({ pet1Id: matches.pet1Id, pet2Id: matches.pet2Id })
    .from(matches)
    .where(or(eq(matches.pet1Id, myPetId), eq(matches.pet2Id, myPetId)));

  const matchedOtherIds = Array.from(
    new Set(myMatches.map((m) => (m.pet1Id === myPetId ? m.pet2Id : m.pet1Id)))
  );

  // isključeni: moj ljubimac + lajkovani + matchovani
  const excluded = Array.from(
    new Set([myPetId, ...swipedToIds, ...matchedOtherIds])
  );

  // kandidati = svi ostali minus isključeni
  const others = await db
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
    .where(
      and(
        ne(pet.id, myPetId),
        excluded.length ? notInArray(pet.id, excluded) : undefined
      )
    );

  return NextResponse.json(
    { pets: await buildPetsWithImages(others) },
    { status: 200 }
  );
}

// helper
async function buildPetsWithImages(others: any[]) {
  const ids = others.map((p) => p.id);
  if (!ids.length) return [];

  const imgs = await db
    .select({
      petId: petImages.petId,
      url: petImages.url,
      sortOrder: petImages.sortOrder,
    })
    .from(petImages)
    .where(inArray(petImages.petId, ids))
    .orderBy(petImages.petId, petImages.sortOrder);

  const map = new Map<string, string[]>();
  for (const im of imgs) {
    const arr = map.get(im.petId) ?? [];
    arr.push(im.url);
    map.set(im.petId, arr);
  }

  return others.map((p) => ({
    ...p,
    images: map.get(p.id) ?? [],
    interesovanja: p.interesovanja
      ? String(p.interesovanja)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [],
  }));
}