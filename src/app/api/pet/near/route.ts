import { NextResponse } from "next/server";
import { eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { pet, user } from "@/db/schema";
import { requireAuth } from "@/lib/auth-server";

// najveci dozvoljeni radijus pretrage (km); podrazumevani je 50
const MAX_RADIUS_KM = 100;
const DEFAULT_RADIUS_KM = 50;

// tudje lokacije se "hvataju" u mrezu od ~0.003 stepena (oko 300 m)
// da se nikad ne otkrije tacna adresa vlasnika
const GRID = 0.003;
const snap = (v: number) => Number((Math.round(v / GRID) * GRID).toFixed(6));

function distanceInMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const R = 6371e3;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.res;

  const userId = auth.user.id;

  const url = new URL(req.url);
  const raw = Number(url.searchParams.get("radiusKm"));
  const radiusKm =
    Number.isFinite(raw) && raw > 0
      ? Math.min(raw, MAX_RADIUS_KM)
      : DEFAULT_RADIUS_KM;

  // 1) lokacija ulogovanog korisnika
  const [me] = await db
    .select({ lat: user.locationLat, lon: user.locationLon })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  if (!me || me.lat == null || me.lon == null) {
    return NextResponse.json({
      success: true,
      pets: [],
      reason: "NO_LOCATION",
    });
  }

  const myLat = Number(me.lat);
  const myLon = Number(me.lon);

  // 2) svi ljubimci + lokacija vlasnika (osim mog)
  const rows = await db
    .select({
      id: pet.id,
      ime: pet.ime,
      lat: user.locationLat,
      lon: user.locationLon,
    })
    .from(pet)
    .innerJoin(user, eq(pet.vlasnikId, user.id))
    .where(ne(pet.vlasnikId, userId));

  const pets = rows
    .filter((p) => p.lat != null && p.lon != null)
    .map((p) => {
      // koordinate i udaljenost racunamo iz "zaokruzene" lokacije
      const lat = snap(Number(p.lat));
      const lon = snap(Number(p.lon));
      const dist = distanceInMeters(myLat, myLon, lat, lon);

      return {
        id: p.id,
        ime: p.ime,
        lat,
        lon,
        distanceM: Math.round(dist / 100) * 100,
      };
    })
    .filter((p) => p.distanceM <= radiusKm * 1000);

  return NextResponse.json({
    success: true,
    radiusKm,
    center: { lat: myLat, lon: myLon },
    pets,
  });
}