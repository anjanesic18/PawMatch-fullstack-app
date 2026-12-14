import { Fredoka, Figtree } from "next/font/google";
import { RiMapPin2Fill } from "@remixicon/react";
import MapLoader from "@/components/MapLoader";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600"] });
const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600"] });

export default function Page() {
  return (
    <div
      className={`${figtree.className} flex h-full flex-col px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-[96px]`}
    >
      <header className="shrink-0">
        <p className="flex items-center gap-1 text-[14px] font-medium text-[#0e3a61]/70">
          <RiMapPin2Fill size={14} className="text-[#f97d2b]" />
          Belgrade
        </p>
        <h1 className={`${fredoka.className} text-2xl font-semibold text-[#0e3a61]`}>
          Discover
        </h1>
        <p className="mt-1 text-[14px] text-[#0e3a61]/60">
          Paws you can find around you.
        </p>
      </header>

      {/* mapa popunjava sav preostali prostor do menija */}
      <div className="relative mt-4 min-h-0 flex-1 overflow-hidden rounded-[28px] shadow-[0_8px_28px_rgba(14,58,97,0.14)]">
        <MapLoader />
      </div>
    </div>
  );
}