// pravila za unos
export const nameRegex = /^[A-Za-zÀ-ÖØ-öø-ÿČĆŽŠĐčćžšđ\s'-]{2,100}$/;
export const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const phoneRegex = /^\+?[0-9]{6,15}$/;

// 
export const passwordRegex =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,72}$/;

export const PASSWORD_RULE_MESSAGE =
  "Lozinka mora da bude duza od 8 znakova, mora da sadrzi barem jedno veliko slovo, jedan broj i jedan karakter.";

// sta god da stigne sa klijentske strane  broj,null objekat pretvara se u tekst bez razmaka ili prazan string
export function str(x: unknown) {
  return typeof x === "string" ? x.trim() : "";
}

export function normalizeEmail(x: unknown) {
  return str(x).toLowerCase();
}

// uklanja razmake i crtice iz telefona
export function cleanPhone(x: unknown) {
  return str(x).replace(/[\s-]/g, "");
}

export const MAX_IMAGE_CHARS = 1_500_000;

const imageDataUrlRegex = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;

export function isValidImageDataUrl(x: unknown): x is string {
  return (
    typeof x === "string" &&
    x.length <= MAX_IMAGE_CHARS &&
    imageDataUrlRegex.test(x)
  );
}

//datum rodjenja da ne moze da bude buducnost

export function isValidBirthDate(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  if (isNaN(d.getTime())) return false;
 
  if (d.toISOString().slice(0, 10) !== s) return false;
  const year = Number(s.slice(0, 4));
  return year >= 1990 && d.getTime() <= Date.now();
}


// ID-jevi su uuid; los ID ne sme da stigne do baze (to bi bila greska 500)
const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(x: unknown): x is string {
  return typeof x === "string" && uuidRegex.test(x);
}