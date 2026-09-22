"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";

type Props = {
  lat: number;
  lon: number;
  stedNavn: string;
};

export function Kart({ lat, lon, stedNavn }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [klar, setKlar] = useState(false);

  useEffect(() => {
    let kart: import("leaflet").Map | undefined;
    let avbrutt = false;

    import("leaflet").then((L) => {
      if (avbrutt || !containerRef.current) return;

      const ikon = L.icon({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
      });

      kart = L.map(containerRef.current, {
        center: [lat, lon],
        zoom: 15,
        scrollWheelZoom: false,
        attributionControl: false,
      });

      // Kun lys OSM-basemap, uansett app-tema. CARTOs gratis dark_all-fliser
      // (brukt her tidligere for en ekte mørk kartvariant) begynte 2026-08-25/26
      // å håndheve API-nøkkel og vannmerke ubetalte requests med "API KEY
      // REQUIRED" rett på flisbildet — se CLAUDE.md-beslutningslogg. Fjernet
      // fremfor å ta avhengighet av en ny konto/nøkkel.
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
      }).addTo(kart);

      L.control
        .attribution({ prefix: false, position: "bottomright" })
        .addAttribution(
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-bidragsytere',
        )
        .addTo(kart);

      L.marker([lat, lon], { icon: ikon, title: stedNavn }).addTo(kart).bindPopup(stedNavn);

      setKlar(true);
    });

    return () => {
      avbrutt = true;
      kart?.remove();
    };
  }, [lat, lon, stedNavn]);

  return (
    <div className="relative isolate h-40 w-full overflow-hidden rounded-2xl md:h-56">
      {!klar && (
        <div
          className="absolute inset-0 animate-pulse bg-foreground/10"
          role="status"
          aria-label="Laster kart…"
        />
      )}
      <div ref={containerRef} className="h-full w-full" aria-hidden={!klar} />
    </div>
  );
}
