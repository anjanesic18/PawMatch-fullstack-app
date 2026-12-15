export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import { normalizeEmail } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rate-limit";

// GET /api/auth/email-exists?email=...  ->  { exists: true | false }
export async function GET(req: Request) {
  // najvise 15 provera u minutu po IP adresi
  const lim = rateLimit(`email-exists:${clientIp(req)}`, 15, 60 * 1000);
  if (!lim.ok) {
    return NextResponse.json(
      { error: "Too many attempts. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(lim.retryAfterSec) } }
    );
  }

  const email = normalizeEmail(new URL(req.url).searchParams.get("email"));
  if (!email) {
    return NextResponse.json({ error: "email is required" }, { status: 400 });
  }

  const rows = await db
    .select({ id: user.id })
    .from(user)
    .where(sql`lower(${user.email}) = ${email}`)
    .limit(1);

  return NextResponse.json({ exists: rows.length > 0 });
}