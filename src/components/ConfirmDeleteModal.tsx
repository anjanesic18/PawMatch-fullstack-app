"use client";

import { Fredoka } from "next/font/google";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });

type Props = {
  open: boolean;
  title?: string;
  description?: string;
  onCancel: () => void;
    onConfirm: () => void;
  loading?: boolean;
  confirmLabel?: string;
  loadingLabel?: string;
    children?: React.ReactNode;
};

export default function ConfirmDeleteModal({
  open,
  title = "Delete account",
  description = "Are you sure you want to delete this account? This can't be undone.",
  onCancel,
   onConfirm,
  loading,
  confirmLabel = "Delete",
  loadingLabel = "Deleting...",
    children,
}: Props) {
  if (!open) return null;

  return (
    <div className="absolute inset-0 z-[60] grid place-items-center bg-black/40 px-6">
      <div className="w-full rounded-3xl bg-[#ebe9dd] p-6 shadow-xl">
        <h2 className={`${fredoka.className} text-[20px] font-semibold text-[#0e3a61]`}>
          {title}
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-[#0e3a61]/70">{description}</p>
                {children}

        <div className="mt-6 flex gap-3">
          <button
            onClick={onCancel}
            disabled={loading}
            className={`${fredoka.className} h-12 flex-1 rounded-full border border-[#0e3a61]/25 text-[16px] font-semibold text-[#0e3a61] transition active:opacity-70 disabled:opacity-50`}
          >
            Cancel
          </button>

          <button
            onClick={onConfirm}
            disabled={loading}
            className={`${fredoka.className} h-12 flex-1 rounded-full bg-[#b8452f] text-[16px] font-semibold text-white transition active:opacity-90 disabled:opacity-50`}
          >
                      {loading ? loadingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}