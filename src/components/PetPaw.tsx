import type { CSSProperties } from "react";

const PAW = "url(/brand/bezsapa.png)";

/* Sloj 1: gornji deo životinja potpuno vidljiv, oštro sečenje na ~73% visine */
const topMask: CSSProperties = {
  WebkitMaskImage: "linear-gradient(to bottom, #000 73%, transparent 73%)",
  maskImage: "linear-gradient(to bottom, #000 73%, transparent 73%)",
};

/* Sloj 2: životinje vidljive samo unutar oblika šape (donji deo tela) */
const pawMask: CSSProperties = {
  WebkitMaskImage: PAW,
  maskImage: PAW,
  WebkitMaskSize: "100% 100%",
  maskSize: "100% 100%",
  WebkitMaskRepeat: "no-repeat",
  maskRepeat: "no-repeat",
  WebkitMaskPosition: "center",
  maskPosition: "center",
};

export default function PetPaw({
  className = "",
  pawOpacity = 1,
}: {
  className?: string;
  pawOpacity?: number;
}) {
  return (
    <div
      className={`pointer-events-none relative aspect-[1206/1500] w-full select-none ${className}`}
    >
      {/* šapa iza */}
      <img
        src="/brand/bezsapa.png"
        alt=""
        aria-hidden
        className="absolute inset-0 h-full w-full"
        style={{ opacity: pawOpacity }}
      />

      {/* životinje: donji deo isečen šapom */}
      <img
        src="/brand/duo2.png"
        alt=""
        aria-hidden
        className="absolute inset-0 h-full w-full"
        style={pawMask}
      />

      {/* životinje: gornji deo (izlaze iznad šape) */}
      <img
        src="/brand/duo2.png"
        alt="Pas i mačka"
        className="absolute inset-0 h-full w-full"
        style={topMask}
      />
    </div>
  );
}