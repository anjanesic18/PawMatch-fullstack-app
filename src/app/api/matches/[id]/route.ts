export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { matches, pet } from "@/db/schema";
import { requireAuth } from "@/lib/auth-server";

// DELETE /api/matches/:id -> odmecuje (brise match; poruke se brisu zbog cascade)
export async function DELETE(
  _: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.res;

  const { id } = await ctx.params;
  const matchId = typeof id === "string" ? id.trim() : "";

  if (!matchId) {
    return NextResponse.json({ error: "matchId is required" }, { status: 400 });
  }

  const myPets = await db
    .select({ id: pet.id })
    .from(pet)
    .where(eq(pet.vlasnikId, auth.user.id));
  const myPetIds = myPets.map((p) => p.id);

  const [m] = await db
    .select({ id: matches.id, pet1Id: matches.pet1Id, pet2Id: matches.pet2Id })
    .from(matches)
    .where(eq(matches.id, matchId));

  // moze da obrise samo onaj ciji je ljubimac u tom match-u
  if (!m || (!myPetIds.includes(m.pet1Id) && !myPetIds.includes(m.pet2Id))) {
    return NextResponse.json({ error: "Match not found" }, { status: 404 });
  }

  await db.delete(matches).where(eq(matches.id, matchId));

  return NextResponse.json({ ok: true });
}