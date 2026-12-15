"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  AttributionControl,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Figtree } from "next/font/google";
import { RiCloudyLine, RiWindyLine, RiCrosshair2Line } from "@remixicon/react";

const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600"] });

type NearPet = {
  id: string;
  ime: string;
  lat: number;
  lon: number;
  demo?: boolean;
};

type Weather = {
  temperature: number;
  windspeed: number;
};

// moja lokacija: tegetna tačka sa belim rubom i laganim kružićem oko nje
const myPinIcon = L.divIcon({
  className: "",
  html: `
    <div style="
      width:18px;
      height:18px;
      border-radius:50%;
      background:#0e3a61;
      border:3px solid white;
      box-shadow:0 0 0 8px rgba(14,58,97,0.18), 0 2px 6px rgba(0,0,0,0.25);
    "></div>
  `,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function createPhotoIcon(name: string, url?: string) {
  const size = 54;
  const initial = escapeHtml((name || "?").charAt(0).toUpperCase());

  const inner = url
    ? `<img src="${escapeHtml(url)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;" />`
    : `<span style="color:white;font-weight:600;font-size:20px;">${initial}</span>`;

  return L.divIcon({
    className: "",
    html: `
      <div style="
        width:${size}px;
        height:${size}px;
        border-radius:50%;
        overflow:hidden;
        display:flex;
        align-items:center;
        justify-content:center;
        background:#f97d2b;
        border:3px solid white;
        box-shadow:0 4px 12px rgba(14,58,97,0.3);
        font-family:${figtree.style.fontFamily}, sans-serif;
      ">
        ${inner}
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function isValidLatLon(lat: number, lon: number) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180
  );
}

function RecenterButton({ center }: { center: [number, number] }) {
  const map = useMap(); // pristup leaflet instanci mape

  return (
    <button
      onClick={() => map.flyTo(center, map.getZoom(), { animate: true })}
      className="absolute bottom-6 right-4 z-[1200] grid h-11 w-11 place-items-center rounded-full bg-white text-[#0e3a61] shadow-[0_4px_14px_rgba(14,58,97,0.2)] transition active:scale-95"
      title="My location"
      aria-label="My location"
    >
      <RiCrosshair2Line size={22} />
    </button>
  );
}

export default function MapClient() {
  const router = useRouter();

  const [center, setCenter] = useState<[number, number] | null>(null);
  const [pets, setPets] = useState<NearPet[]>([]);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [photos, setPhotos] = useState<Record<string, string>>({});

  useEffect(() => {
    async function loadData() {
      try {
        const coords = await new Promise<{ lat: number; lon: number }>(
          (resolve, reject) => {
            if (!("geolocation" in navigator)) {
              reject(new Error("NO_GEO"));
              return;
            }

            navigator.geolocation.getCurrentPosition(
              (pos) =>
                resolve({
                  lat: pos.coords.latitude,
                  lon: pos.coords.longitude,
                }),
              (err) => reject(err),
              { enableHighAccuracy: true, timeout: 10000 }
            );
          }
        );

        if (!isValidLatLon(coords.lat, coords.lon)) {
          setError("Can't read your location (invalid coordinates).");
          return;
        }

        // 2) sačuvaj lokaciju
        const saveRes = await fetch("/api/user/location", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(coords),
        });

        const saveJson = await saveRes.json();

        if (!saveRes.ok || !saveJson.success) {
          setError("Can't save your location. Please allow location access.");
          return;
        }

        // 3) CENTER
        setCenter([coords.lat, coords.lon]);

        // 4) Near pets
        const nearRes = await fetch("/api/pet/near?radiusKm=100");
        const nearJson = await nearRes.json();

        if (nearJson?.success && Array.isArray(nearJson.pets)) {
          setPets(nearJson.pets);
        } else {
          setPets([]);
        }

        // 5) Weather
        try {
          const weatherRes = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current_weather=true`
          );
          const weatherJson = await weatherRes.json();

          if (weatherJson?.current_weather) {
            setWeather({
              temperature: weatherJson.current_weather.temperature,
              windspeed: weatherJson.current_weather.windspeed,
            });
          }
        } catch (err) {
          console.error("Weather error:", err);
        }
      } catch (e: any) {
        // ako je user blokirao location
        setError("Can't read your location. Please allow location in your browser.");
      }
    }

    loadData();
  }, []);

  // fotke ljubimaca za markere (privremeno: po jedan zahtev po ljubimcu)
  useEffect(() => {
    let cancelled = false;

    pets.forEach((p) => {
      fetch(`/api/pet/${p.id}`)
        .then((r) => r.json())
        .then((j) => {
          if (cancelled) return;
          const url = j?.pet?.images?.[0]?.url ?? "";
          setPhotos((prev) => ({ ...prev, [p.id]: url }));
        })
        .catch(() => {});
    });

    return () => {
      cancelled = true;
    };
  }, [pets]);

  if (error) {
    return (
      <div className={`${figtree.className} p-5 text-[13px] text-[#b8452f]`}>
        {error}
      </div>
    );
  }

  if (!center) {
    return (
      <div className={`${figtree.className} p-5 text-sm text-[#0e3a61]/60`}>
        Loading...
      </div>
    );
  }

  return (
    <div className={`${figtree.className} relative h-full w-full`}>
      {weather && (
        <div className="absolute left-4 top-4 z-[1000] flex items-center gap-3 whitespace-nowrap rounded-full bg-white px-4 py-2 text-[14px] font-medium text-[#0e3a61] shadow-[0_4px_14px_rgba(14,58,97,0.15)]">
          <span className="flex items-center gap-1.5">
            <RiCloudyLine size={17} className="text-[#0e3a61]/70" />
            {weather.temperature}°C
          </span>
          <span className="h-3.5 w-px bg-[#0e3a61]/15" />
          <span className="flex items-center gap-1.5">
            <RiWindyLine size={17} className="text-[#0e3a61]/70" />
            {weather.windspeed} km/h
          </span>
        </div>
      )}

          <MapContainer
        center={center}
        zoom={13}
        zoomControl={false}
        attributionControl={false}
        style={{ height: "100%", width: "100%" }}
      >
        <AttributionControl prefix={false} position="bottomleft" />     <TileLayer
          className="map-soft"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <RecenterButton center={center} />

        <Marker position={center} icon={myPinIcon}>
          <Popup>You are here</Popup>
        </Marker>

        {pets.map((p, i) => {
          const plat = Number(p.lat);
          const plon = Number(p.lon);

          if (!isValidLatLon(plat, plon)) return null;

          // mali pomak da se markeri ne poklope
          const offset = ((i % 6) - 3) * 0.00035;
          const platJ = plat + offset;
          const plonJ = plon + offset;

          return (
            <Marker
              key={p.id}
              position={[platJ, plonJ]}
                           icon={createPhotoIcon(p.ime, photos[p.id])}
            >
              <Popup>
                <div
                  style={{ cursor: "pointer", fontFamily: figtree.style.fontFamily }}
                  onClick={() => router.push(`/pet/${p.id}`)}
                >
                  <b style={{ color: "#0e3a61", fontSize: 15 }}>{p.ime}</b>
                  <br />
                  <small style={{ color: "#f97d2b", fontWeight: 600 }}>
                    View profile
                  </small>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}