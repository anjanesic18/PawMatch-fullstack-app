"use client";

import { useRouter } from "next/navigation";
import { Fredoka, Figtree } from "next/font/google";
import { RiArrowLeftLine } from "@remixicon/react";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });
const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600"] });

export default function TermsPage() {
  const router = useRouter();

  return (
    <main
      className={`${figtree.className} px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-[110px]`}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Back"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#0e3a61]/20 text-[#0e3a61] transition active:opacity-70"
        >
          <RiArrowLeftLine size={20} />
        </button>
        <h1 className={`${fredoka.className} text-2xl font-semibold leading-tight text-[#0e3a61]`}>
          Terms and Conditions
        </h1>
      </div>

      <div className="mt-6 space-y-6 text-[15px] leading-relaxed text-[#0e3a61]/75">
        <div>
          <h2 className={`${fredoka.className} text-[20px] font-semibold text-[#0e3a61]`}>
            General Site Usage
          </h2>
          <p className="mt-1 text-[13px] text-[#0e3a61]/50">
            Last Revised: December 16, 2023
          </p>
        </div>

        <p>
          Welcome to <span className="font-semibold text-[#0e3a61]">www.pawmatch.info</span>. This
          site is provided as a service to our visitors and may be used for informational purposes
          only.
        </p>

        <section>
          <h3 className={`${fredoka.className} text-[17px] font-semibold text-[#0e3a61]`}>
            1. Your Agreement
          </h3>
          <p className="mt-2">
            By using this Site, you agree to be bound by, and to comply with, these Terms and
            Conditions. If you do not agree to these Terms, please do not use this site.
          </p>
        </section>

        <section>
          <h3 className={`${fredoka.className} text-[17px] font-semibold text-[#0e3a61]`}>
            2. Privacy
          </h3>
          <p className="mt-2">
            Please review our Privacy Policy, which also governs your visit to this Site, to
            understand our practices.
          </p>
        </section>

        <section>
          <h3 className={`${fredoka.className} text-[17px] font-semibold text-[#0e3a61]`}>
            3. Linked Sites
          </h3>
          <p className="mt-2">
            This Site may contain links to other independent third-party Web sites ("Linked
            Sites"). These Linked Sites are provided solely as a convenience to our visitors.
          </p>
        </section>
      </div>
    </main>
  );
}
