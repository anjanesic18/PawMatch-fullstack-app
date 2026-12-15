export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { and, asc, eq, or } from "drizzle-orm";

import { db } from "@/db";
import { matches, messages, pet, petImages } from "@/db/schema";
import { requireAuth } from "@/lib/auth-server";
import { isUuid, str } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";

const MAX_MESSAGE_LENGTH = 1000;

function bad(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

async function getMyPetId(userId: string) {
  const [row] = await db
    .select({ id: pet.id })
    .from(pet)
    .where(eq(pet.vlasnikId, userId));
  return row?.id ?? null;
}

// =====================
// GET /api/matches/:id/message  -> lista poruka
// =====================
export async function GET(
  _: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.res;

  const { id } = await ctx.params;
  if (!isUuid(id)) return bad("Match not found.", 404);
  const matchId = id;

  const myPetId = await getMyPetId(auth.user.id);
  if (!myPetId) return bad("You don't have a pet profile yet.");

  // bezbednost: samo ucesnici meca mogu da citaju poruke
  const [m] = await db
    .select({
      id: matches.id,
      pet1Id: matches.pet1Id,
      pet2Id: matches.pet2Id,
    })
    .from(matches)
    .where(
      and(
        eq(matches.id, matchId),
        or(eq(matches.pet1Id, myPetId), eq(matches.pet2Id, myPetId))
      )
    );

  if (!m) return bad("Match not found.", 404);

  const otherPetId = m.pet1Id === myPetId ? m.pet2Id : m.pet1Id;

  const [other] = await db
    .select({ id: pet.id, ime: pet.ime })
    .from(pet)
    .where(eq(pet.id, otherPetId));

  const [avatarRow] = await db
    .select({ url: petImages.url })
    .from(petImages)
    .where(eq(petImages.petId, otherPetId))
    .orderBy(asc(petImages.sortOrder))
    .limit(1);

  const otherPet = {
    id: otherPetId,
    ime: other?.ime ?? "Chat",
    avatar: avatarRow?.url ?? null,
  };

  const list = await db
    .select({
      id: messages.id,
      matchId: messages.matchId,
      senderPetId: messages.senderPetId,
      text: messages.text,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .where(eq(messages.matchId, matchId))
    .orderBy(asc(messages.createdAt));

  return NextResponse.json({ myPetId, otherPet, messages: list }, { status: 200 });
}

// =====================
// POST /api/matches/:id/message  -> posalji poruku
// body: { text: string }
// =====================
export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.res;

  const { id } = await ctx.params;
  if (!isUuid(id)) return bad("Match not found.", 404);
  const matchId = id;

  // najvise 30 poruka u minutu
  const lim = rateLimit(`msg:${auth.user.id}`, 30, 60 * 1000);
  if (!lim.ok) return bad("You're sending messages too fast. Slow down a little.", 429);

  const body = await req.json().catch(() => null);
  const text = str(body?.text);

  if (!text) return bad("Message can't be empty.");
  if (text.length > MAX_MESSAGE_LENGTH) {
    return bad(`Message is too long (max ${MAX_MESSAGE_LENGTH} characters).`);
  }

  const myPetId = await getMyPetId(auth.user.id);
  if (!myPetId) return bad("You don't have a pet profile yet.");

  const [m] = await db
    .select({ id: matches.id })
    .from(matches)
    .where(
      and(
        eq(matches.id, matchId),
        or(eq(matches.pet1Id, myPetId), eq(matches.pet2Id, myPetId))
      )
    );

  if (!m) return bad("Match not found.", 404);

  const [inserted] = await db
    .insert(messages)
    .values({ matchId, senderPetId: myPetId, text })
    .returning({
      id: messages.id,
      matchId: messages.matchId,
      senderPetId: messages.senderPetId,
      text: messages.text,
      createdAt: messages.createdAt,
    });

  return NextResponse.json({ ok: true, message: inserted }, { status: 201 });
}