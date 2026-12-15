"use client";

import { useEffect, useState } from "react";
import { Fredoka } from "next/font/google";
import {
  RiCheckLine,
  RiCloseLine,
  RiDeleteBinLine,
  RiErrorWarningLine,
} from "@remixicon/react";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });

type UserRow = {
  id: string;
  ime: string | null;
  prezime: string | null;
  email: string;
  uloga: string;
  brojTelefona: string | null;
  createdAt: string | null;
};

type PetRow = {
  id: string;
  vlasnikId: string;
  ime: string;
  opis: string;
  vrsta: string;
  pol: string | null;
  datumRodjenja: string | null;
  grad: string | null;
  interesovanja: string | null;
};

function Info({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-[12px] font-medium text-[#0e3a61]/50">{label}</p>
      <p className="mt-0.5 break-words text-[15px] text-[#0e3a61]">{value || "—"}</p>
    </div>
  );
}

function sexText(p?: string | null) {
  if (p === "male") return "Male";
  if (p === "female") return "Female";
  return "";
}

export default function AdminUsersTable({
  users,
  pets,
}: {
  users: UserRow[];
  pets: PetRow[];
}) {
  const [items, setItems] = useState<UserRow[]>(users);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  // detalji korisnika (prozor odozdo)
  const [openId, setOpenId] = useState<string | null>(null);
  const [petImg, setPetImg] = useState("");
    const [ownerImg, setOwnerImg] = useState("");

  const openUser = items.find((u) => u.id === openId) ?? null;
  const openPet = openUser ? pets.find((p) => p.vlasnikId === openUser.id) ?? null : null;

  // slika ljubimca se učita tek kad se otvori korisnik
  useEffect(() => {
    setPetImg("");
    if (!openPet) return;

    let cancelled = false;
    fetch(`/api/pet/${openPet.id}`)
      .then((r) => r.json())
      .then((j) => {
        if (!cancelled) setPetImg(j?.pet?.images?.[0]?.url ?? "");
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [openPet?.id]);
    // fotka vlasnika se uƒçita tek kad se otvori korisnik (samo admin sme da je vidi)
  useEffect(() => {
    setOwnerImg("");
    if (!openId) return;

    let cancelled = false;
    fetch(`/api/admin/user/${openId}`, { credentials: "include" })
      .then((r) => r.json())
      .then((j) => {
        if (!cancelled) setOwnerImg(j?.slika ?? "");
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [openId]);


  // ====== DELETE USER ======
  async function deleteUser(userId: string) {
    setLoadingId(userId);
    setErrMsg(null);

    const res = await fetch(`/api/admin/user/${userId}`, {
      method: "DELETE",
      credentials: "include",
    });

    setLoadingId(null);

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setErrMsg(data?.error ?? "Couldn't delete this user.");
      return false;
    }

    setItems((prev) => prev.filter((u) => u.id !== userId));
    setSuccessMsg("User deleted.");

    setTimeout(() => {
      setSuccessMsg(null);
    }, 3000);

    return true;
  }

  const interests = (openPet?.interesovanja ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <>
      {successMsg && (
        <p className="mt-4 flex items-center gap-1.5 text-[13px] text-[#2f7d4f]">
          <RiCheckLine size={16} />
          {successMsg}
        </p>
      )}
      {errMsg && (
        <p className="mt-4 flex items-start gap-1.5 text-[13px] text-[#b8452f]">
          <RiErrorWarningLine size={15} className="mt-0.5 shrink-0" />
          {errMsg}
        </p>
      )}

      {/* ===== LISTA ===== */}
      <div className="mt-4 divide-y divide-[#0e3a61]/10">
        {items.map((u) => {
          const fullName = `${u.ime ?? ""} ${u.prezime ?? ""}`.trim() || "—";
          const initial = (u.ime ?? u.email).charAt(0).toUpperCase();
          const isAdmin = u.uloga === "admin";

          return (
            <div key={u.id} className="flex items-center gap-3 py-3.5">
              {/* klik na krug ili ime otvara detalje */}
              <button
                type="button"
                onClick={() => setOpenId(u.id)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left transition active:opacity-70"
              >
                <div
                  className={`${fredoka.className} grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#f97d2b]/15 text-lg font-semibold text-[#f97d2b]`}
                >
                  {initial}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[15px] font-semibold text-[#0e3a61]">
                      {fullName}
                    </p>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                        isAdmin
                          ? "bg-[#f97d2b] text-white"
                          : "bg-[#0e3a61]/10 text-[#0e3a61]/60"
                      }`}
                    >
                      {isAdmin ? "Admin" : "User"}
                    </span>
                  </div>
                  <p className="truncate text-[13px] text-[#0e3a61]/60">{u.email}</p>
                </div>
              </button>

              <button
                onClick={() => setConfirmId(u.id)}
                disabled={loadingId === u.id}
                aria-label={`Delete ${fullName}`}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#b8452f] transition active:bg-[#b8452f]/10 disabled:opacity-50"
              >
                <RiDeleteBinLine size={20} />
              </button>
            </div>
          );
        })}

        {items.length === 0 && (
          <p className="py-6 text-center text-sm text-[#0e3a61]/50">No users.</p>
        )}
      </div>

      {/* ===== DETALJI KORISNIKA I LJUBIMCA ===== */}
      {openUser && (
        <div
          className="absolute inset-0 z-[60] flex items-end bg-black/40"
          onClick={() => setOpenId(null)}
        >
          <div
            className="max-h-[88%] w-full overflow-y-auto rounded-t-3xl bg-[#ebe9dd] px-6 pb-[calc(env(safe-area-inset-bottom)+28px)] pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#0e3a61]/20" />

            <div className="flex items-center justify-between">
              <h2 className={`${fredoka.className} text-[20px] font-semibold text-[#0e3a61]`}>
                {`${openUser.ime ?? ""} ${openUser.prezime ?? ""}`.trim() || "User"}
              </h2>
              <button
                type="button"
                onClick={() => setOpenId(null)}
                aria-label="Close"
                className="grid h-9 w-9 place-items-center rounded-full text-[#0e3a61]/60 transition active:bg-[#0e3a61]/10"
              >
                <RiCloseLine size={22} />
              </button>
            </div>

            {/* Vlasnik */}
            <h3 className="mt-5 text-[13px] font-semibold uppercase tracking-wide text-[#f97d2b]">
              Owner
            </h3>
                        <div className="mt-3 flex justify-center">
              {ownerImg ? (
                <img
                  src={ownerImg}
                  alt="Owner"
                  className="h-28 w-28 rounded-full border-2 border-[#f97d2b] object-cover"
                />
              ) : (
                <div className="grid h-28 w-28 place-items-center rounded-full border border-dashed border-[#0e3a61]/25 text-center text-[12px] text-[#0e3a61]/50">
                  No photo
                </div>
              )}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-4">
              <Info label="First name" value={openUser.ime} />
              <Info label="Last name" value={openUser.prezime} />
              <div className="col-span-2">
                <Info label="E-mail" value={openUser.email} />
              </div>
              <Info label="Phone" value={openUser.brojTelefona} />
              <Info label="Role" value={openUser.uloga === "admin" ? "Admin" : "User"} />
              <Info
                label="Joined"
                value={
                  openUser.createdAt
                    ? new Date(openUser.createdAt).toLocaleDateString()
                    : null
                }
              />
            </div>

            {/* Ljubimac */}
            <div className="mt-6 border-t border-[#0e3a61]/10 pt-5">
              <h3 className="text-[13px] font-semibold uppercase tracking-wide text-[#f97d2b]">
                Pet
              </h3>

              {!openPet && (
                <p className="mt-3 text-[14px] text-[#0e3a61]/60">No pet profile yet.</p>
              )}

              {openPet && (
                <>
                  {petImg && (
                    <img
                      src={petImg}
                      alt={openPet.ime}
                      className="mt-3 h-48 w-full rounded-2xl object-cover"
                    />
                  )}

                  <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4">
                    <Info label="Name" value={openPet.ime} />
                    <Info label="Species" value={openPet.vrsta === "dog" ? "Dog" : "Cat"} />
                    <Info label="Sex" value={sexText(openPet.pol)} />
                    <Info label="Birth date" value={openPet.datumRodjenja} />
                    <div className="col-span-2">
                      <Info label="Location" value={openPet.grad} />
                    </div>
                    <div className="col-span-2">
                      <Info label="About" value={openPet.opis} />
                    </div>
                  </div>

                  {interests.length > 0 && (
                    <div className="mt-4">
                      <p className="text-[12px] font-medium text-[#0e3a61]/50">Interests</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {interests.map((i) => (
                          <span
                            key={i}
                            className="rounded-full border border-[#0e3a61]/15 px-3 py-1 text-[13px] font-medium text-[#0e3a61]"
                          >
                            {i}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Brisanje korisnika */}
            <button
              type="button"
              onClick={() => setConfirmId(openUser.id)}
              disabled={loadingId === openUser.id}
              className={`${fredoka.className} mt-7 flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#b8452f] text-[16px] font-semibold text-[#b8452f] transition active:bg-[#b8452f]/10 disabled:opacity-50`}
            >
              <RiDeleteBinLine size={20} />
              Delete user
            </button>
          </div>
        </div>
      )}

      {/* ===== CONFIRM MODAL ===== */}
      <ConfirmDeleteModal
        open={!!confirmId}
        onCancel={() => setConfirmId(null)}
        onConfirm={async () => {
          if (!confirmId) return;
          const ok = await deleteUser(confirmId);
          if (ok && openId === confirmId) setOpenId(null);
          setConfirmId(null);
        }}
        loading={loadingId !== null}
      />
    </>
  );
}