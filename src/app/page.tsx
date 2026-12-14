import Link from "next/link";

const NAVY = "#0e3a61";

export default function HomePage() {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-[#08263f] sm:py-6">
      <main
        className="relative h-dvh w-full max-w-[402px] overflow-hidden sm:h-[874px] sm:rounded-[44px] sm:shadow-2xl"
        style={{ backgroundColor: NAVY }}
      >
        {/* ŠAPA u pozadini */}
        <img
          src="/brand/paw.png"
          alt=""
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-[30%] z-0 w-[520px] max-w-none -translate-x-1/2 -rotate-[14deg] select-none"
          style={{ filter: "brightness(0) invert(1)", opacity: 0.12 }}
        />

               {/* PAS I MAČKA */}
                {/* PAS I MAČKA */}
        <div
          className="pointer-events-none absolute bottom-[90px] left-0 z-10 aspect-[1206/1532] w-full overflow-hidden"
          style={{
            WebkitMaskImage: "linear-gradient(to bottom, #000 72%, transparent 100%)",
            maskImage: "linear-gradient(to bottom, #000 72%, transparent 100%)",
          }}
        >
          <img
            src="/brand/pasMacka.png"
            alt="Pas i mačka"
            className="absolute left-0 w-full max-w-none select-none"
            style={{ top: "-45.37%" }}
          />
        </div>

        {/* LOGO + SLOGAN */}
        <header className="absolute inset-x-0 top-[calc(env(safe-area-inset-top)+110px)] z-20 flex justify-center">
          <div className="relative aspect-[960/215] w-[68%] overflow-hidden">
            <img
              src="/brand/logo-tagline.png"
              alt="PawMatch - Meet your pet!"
              className="absolute max-w-none"
              style={{
                width: `${(1200 / 960) * 100}%`,
                left: `${(-120 / 960) * 100}%`,
                top: `${(-250 / 215) * 100}%`,
              }}
            />
          </div>
        </header>

        {/* Prelaz u plavu iza dugmeta */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[190px] bg-gradient-to-t from-[#0e3a61] via-[#0e3a61]/90 to-transparent" />

        {/* DUGME -> /welcome */}
        <div className="absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+56px)] z-30 px-6">
          <Link
            href="/welcome"
            className="flex h-14 w-full items-center justify-center rounded-full bg-[#f97d2b] text-[17px] font-semibold text-white transition active:opacity-90"
          >
            Get started
          </Link>
        </div>
      </main>
    </div>
  );
}