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

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
      }).addTo(kart);

      const morkPane = kart.createPane("kartMorkFliser");
      morkPane.style.zIndex = "350";
      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
        pane: "kartMorkFliser",
        subdomains: "abcd",
        maxZoom: 19,
      }).addTo(kart);

      // Manuell, samlet attribusjon i stedet for én per fliselag — Leaflet
      // dedupliserer ikke på tvers av lag, så to attribution-strenger med
      // "OpenStreetMap" i seg begge blir stående (det var det som ble for stort).
      L.control
        .attribution({ prefix: false, position: "bottomright" })
        .addAttribution(
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-bidragsytere',
        )
        .addAttribution('<a href="https://carto.com/attributions">CARTO</a>')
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
