/**
 * Pretvara izabranu sliku u URL koji backend upisuje u pet_images.url.
 *
 * TRENUTNO: slika se smanji (najduža strana 1000 px) i vrati kao data URL,
 * pa backend ne treba menjati.
 * KASNIJE: ovde pošalji fajl na pravo skladište i vrati https URL slike.
 */
export async function uploadPhoto(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Odaberi sliku.");
  }
  return compressToDataUrl(file, 1000, 0.82);
}

function compressToDataUrl(file: File, maxSide: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Slika se ne može obraditi."));
        return;
      }
      // bela podloga (providni PNG inače postane crn u JPEG-u)
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      resolve(canvas.toDataURL("image/jpeg", quality));
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Slika se ne može učitati."));
    };

    img.src = objectUrl;
  });
}