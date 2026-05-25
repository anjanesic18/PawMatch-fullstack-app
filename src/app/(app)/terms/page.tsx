"use client";
import { useRouter } from "next/navigation";

export default function TermsPage() {
  const router = useRouter();

  return (
    <main className="mx-auto w-full max-w-[420px] px-5 pb-10 pt-6">
      {/* Header sa Back dugmetom - isto kao na tvojim slikama */}
      <div className="flex items-center gap-3 mb-8">
        <button
          type="button"
          onClick={() => router.back()}
          className="grid h-9 w-9 place-items-center rounded-full border border-slate-200 bg-white"
        >
          ←
        </button>
        <h1 className="text-lg font-semibold text-slate-900">Terms and Conditions</h1>
      </div>

      {/* Sadržaj pravila */}
      <div className="space-y-6 text-sm leading-relaxed text-slate-700">
        <div>
          <h2 className="text-base font-bold text-slate-900">General Site Usage</h2>
          <p className="text-xs text-slate-400 mt-1">Last Revised: December 16, 2023</p>
        </div>

        <p>
          Welcome to <span className="font-medium">www.pawmatch.info</span>. This site is provided as a service to our visitors and may be used for informational purposes only.
        </p>

        <section>
          <h3 className="font-bold text-slate-900 uppercase">1. Your Agreement</h3>
          <p className="mt-2">
            By using this Site, you agree to be bound by, and to comply with, these Terms and Conditions. If you do not agree to these Terms, please do not use this site.
          </p>
        </section>

        <section>
          <h3 className="font-bold text-slate-900 uppercase">2. Privacy</h3>
          <p className="mt-2">
            Please review our Privacy Policy, which also governs your visit to this Site, to understand our practices.
          </p>
        </section>

        <section>
          <h3 className="font-bold text-slate-900 uppercase">3. Linked Sites</h3>
          <p className="mt-2">
            This Site may contain links to other independent third-party Web sites ("Linked Sites"). These Linked Sites are provided solely as a convenience to our visitors.
          </p>
        </section>
      </div>
    </main>
  );
}