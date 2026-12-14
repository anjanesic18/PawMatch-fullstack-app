export type RegisterDraft = {
  ime: string;
  prezime: string;
  email: string;
  prefix: string;
  brojTelefona: string;
  adresa: string;
  slika: string;
};
export type PetDraft = {
  ime: string;
  opis: string;
   vrsta: "dog" | "cat" | "";
  pol: "male" | "female" | "";
  grad: string;
  datumRodjenja: string;
  interesovanja: string;
  imageUrl: string;
};

const REG_KEY = "pm_register_draft";
const PET_KEY = "pm_pet_draft";
const ACC_KEY = "pm_account_created";

/* Lozinka se čuva samo u memoriji (nestaje pri osvežavanju stranice) */
let passwordInMemory = "";

function store(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    store()?.setItem(key, JSON.stringify(value));
  } catch {
    /* pun prostor ili blokirano: ignorišemo */
  }
}

function read<T>(key: string): T | null {
  try {
    const raw = store()?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveRegisterDraft(draft: RegisterDraft, password: string) {
  write(REG_KEY, draft);
  passwordInMemory = password;
}

export function loadRegisterDraft(): { draft: RegisterDraft | null; password: string } {
  return { draft: read<RegisterDraft>(REG_KEY), password: passwordInMemory };
}

export function savePetDraft(draft: PetDraft) {
  write(PET_KEY, draft);
}

export function loadPetDraft(): PetDraft | null {
  return read<PetDraft>(PET_KEY);
}

export function markAccountCreated() {
  write(ACC_KEY, true);
}

export function isAccountCreated(): boolean {
  return read<boolean>(ACC_KEY) === true;
}

export function clearRegistration() {
  passwordInMemory = "";
  try {
    store()?.removeItem(REG_KEY);
    store()?.removeItem(PET_KEY);
    store()?.removeItem(ACC_KEY);
  } catch {}
}

/* Pozivni broj + broj bez početne nule, samo cifre (backend prima samo cifre) */
export function buildFullPhone(prefix: string, raw: string): string {
  const digits = raw.replace(/[\s-]/g, "").replace(/^0+/, "");
  return prefix + digits;
}