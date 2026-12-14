export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";

// GET /api/auth/email-exists?email=...  ->  { exists: true | false }
export async function GET(req: Request) {
  const email = new URL(req.url).searchParams.get("email")?.trim() ?? "";
  if (!email) {
    return NextResponse.json({ error: "email is required" }, { status: 400 });
  }

  const rows = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);

  return NextResponse.json({ exists: rows.length > 0 });
}