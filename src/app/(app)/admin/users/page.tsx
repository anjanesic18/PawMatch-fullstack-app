import { db } from "@/db";
import { pet, user } from "@/db/schema";
import { requireAdmin } from "@/lib/auth-server";
import { desc } from "drizzle-orm";
import AdminUsersTable from "./AdminUsersTable";
import Link from "next/link";
import { Fredoka, Figtree } from "next/font/google";
import { RiArrowLeftLine } from "@remixicon/react";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });
const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600"] });

export default async function AdminUsersPage() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return (
      <div
        className={`${figtree.className} px-5 pt-[calc(env(safe-area-inset-top)+24px)] text-sm text-[#0e3a61]/60`}
      >
        You don't have access.
      </div>
    );
  }

  const rows = await db
    .select({
      id: user.id,
      ime: user.ime,
      prezime: user.prezime,
      email: user.email,
      uloga: user.uloga,
      brojTelefona: user.brojTelefona,
      createdAt: user.createdAt,
    })
    .from(user)
    .orderBy(desc(user.id)); // ako nema createdAt, ovo je sigurno

  // datum pretvaramo u tekst da bi mogao u klijentsku komponentu
  const users = rows.map((u) => ({
    ...u,
    createdAt: u.createdAt ? u.createdAt.toISOString() : null,
  }));

  // ljubimci bez slika (slika se učita tek kad admin otvori korisnika)
  const pets = await db
    .select({
      id: pet.id,
      vlasnikId: pet.vlasnikId,
      ime: pet.ime,
      opis: pet.opis,
      vrsta: pet.vrsta,
      pol: pet.pol,
      datumRodjenja: pet.datumRodjenja,
      grad: pet.grad,
      interesovanja: pet.interesovanja,
    })
    .from(pet);

  return (
    <div
      className={`${figtree.className} px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-[110px]`}
    >
      <div className="flex items-center gap-3">
        <Link
          href="/settings"
          aria-label="Back"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#0e3a61]/20 text-[#0e3a61] transition active:opacity-70"
        >
          <RiArrowLeftLine size={20} />
        </Link>

        <h1 className={`${fredoka.className} text-2xl font-semibold text-[#0e3a61]`}>
          Users
        </h1>
      </div>

      <p className="mt-3 text-[14px] text-[#0e3a61]/60">
        {users.length} {users.length === 1 ? "user" : "users"} in total. Tap a user to see
        their details.
      </p>

      <AdminUsersTable users={users} pets={pets} />
    </div>
  );
}