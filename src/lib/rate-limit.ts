// jednostavno ogranicenje broja pokusaja (u memoriji servera)
// Napomena: radi na jednom serveru. Na vise servera treba zajednicka baza (npr. Redis).

type Entry = { count: number; resetAt: number };
const store = new Map<string, Entry>();

export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();

  // povremeno brisemo stare zapise da mapa ne raste
  if (store.size > 5000) {
    for (const [k, v] of store) if (v.resetAt <= now) store.delete(k);
  }

  const e = store.get(key);
  if (!e || e.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSec: 0 };
  }

  e.count++;
  if (e.count > max) {
    return { ok: false, retryAfterSec: Math.ceil((e.resetAt - now) / 1000) };
  }
  return { ok: true, retryAfterSec: 0 };
}

export function resetRateLimit(key: string) {
  store.delete(key);
}

export function clientIp(req: Request) {
  const xf = req.headers.get("x-forwarded-for");
  return xf?.split(",")[0].trim() || "local";
}