export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { user } from "@/db/schema";
import { requireAdmin } from "@/lib/auth-server";
import { isUuid } from "@/lib/validation";
import { deleteUserAccount } from "@/lib/delete-user";

// DELETE /api/admin/user/:id -> admin brise korisnika
export async function DELETE(
  _: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.res;

  const { id } = await ctx.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  if (auth.user.id === id) {
    return NextResponse.json(
      { error: "You can't delete your own account." },
      { status: 400 }
    );
  }

  try {
    await deleteUserAccount(id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("DELETE user error:", e);
    return NextResponse.json({ error: "Couldn't delete this user." }, { status: 500 });
  }
}

// GET /api/admin/user/:id -> samo fotka vlasnika (za proveru identiteta)
export async function GET(
  _: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.res;

  const { id } = await ctx.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  const [row] = await db
    .select({ slika: user.slika })
    .from(user)
    .where(eq(user.id, id))
    .limit(1);

  if (!row) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  return NextResponse.json({ slika: row.slika ?? null });
}