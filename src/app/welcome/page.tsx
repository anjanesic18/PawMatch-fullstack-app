import Link from "next/link";
import { Fredoka } from "next/font/google";
import PetPaw from "@/components/PetPaw";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });

const NAVY = "#0e3a61";
const BEIGE = "#ebe9dd";

const btn = `${fredoka.className} flex h-14 w-full items-center justify-center rounded-full text-[17px] font-semibold transition active:opacity-90`;

export default function WelcomePage() {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-[#08263f] sm:py-6">
      <main
        className="relative h-dvh w-full max-w-[402px] overflow-hidden sm:h-[874px] sm:rounded-[44px] sm:shadow-2xl"
        style={{ backgroundColor: NAVY }}
      >
        {/* ŠAPA + PAS I MAČKA pri vrhu */}
               <PetPaw className="absolute left-0 top-[calc(env(safe-area-inset-top)+70px)] z-10" />

        {/* NASLOV + DUGMAD: centrirani u praznom prostoru ispod šape */}
              <div className="absolute inset-x-0 bottom-0 top-[530px] z-20 flex flex-col items-center justify-center gap-7 px-6 pb-[env(safe-area-inset-bottom)]">
          <h1
            className={`${fredoka.className} text-center text-[30px] font-semibold leading-[1.2]`}
            style={{ color: BEIGE }}
          >
            Let’s meet new
            <br />
            pawple around you
          </h1>

          <div className="flex w-full flex-col gap-4">
            <Link href="/login" className={`${btn} bg-[#f97d2b] text-white`}>
              Login
            </Link>
            <Link
              href="/register"
              className={`${btn} border-2 text-[#ebe9dd]`}
              style={{ borderColor: BEIGE }}
            >
              Register
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}