"use client";

import { useEffect, useRef } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface Position {
  lat: number;
  lng: number;
}

interface LocationMapPickerProps {
  position: Position | null;
  accentColor?: string;
  onPositionChange: (pos: Position, address: string) => void;
}

function createPinIcon(color: string) {
  return new L.DivIcon({
    className: "",
    html: `<div style="width:28px;height:28px;background:${color};border:3px solid #F6F0EA;border-radius:50%;box-shadow:0 4px 14px rgba(0,0,0,0.45);transform:translate(-50%,-50%)"></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1&accept-language=es`,
      { headers: { "User-Agent": "AgendamientoSaaS/1.0" } }
    );
    if (!res.ok) return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    const data = await res.json();
    const addr = data.address || {};
    const parts: string[] = [];
    if (addr.house_number && addr.road) parts.push(`${addr.road} ${addr.house_number}`);
    else if (addr.road) parts.push(addr.road);
    if (addr.suburb && !parts.some((p) => p.includes(addr.suburb))) parts.push(addr.suburb);
    const city = addr.city || addr.town || addr.village;
    if (city && !parts.some((p) => p.includes(city))) parts.push(city);
    return parts.length > 0 ? parts.join(", ") : data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  } catch {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
}

function MapSync({ position }: { position: Position | null }) {
  const map = useMap();
  const initialized = useRef(false);

  useEffect(() => {
    if (!position) return;
    if (!initialized.current) {
      map.setView([position.lat, position.lng], 15, { animate: true });
      initialized.current = true;
    } else {
      map.flyTo([position.lat, position.lng], Math.max(map.getZoom(), 15), {
        animate: true,
        duration: 0.7,
      });
    }
  }, [position, map]);

  return null;
}

function ClickHandler({
  onPositionChange,
}: {
  onPositionChange: (pos: Position, address: string) => void;
}) {
  useMapEvents({
    async click(e) {
      const { lat, lng } = e.latlng;
      const label = await reverseGeocode(lat, lng);
      onPositionChange({ lat, lng }, label);
    },
  });
  return null;
}

export function LocationMapPicker({
  position,
  accentColor = "#D7835B",
  onPositionChange,
}: LocationMapPickerProps) {
  const icon = createPinIcon(accentColor);

  return (
    <div className="w-full h-60">
      <MapContainer
        center={position ? [position.lat, position.lng] : [-2.1709, -79.9224]}
        zoom={13}
        className="w-full h-full"
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapSync position={position} />
        <ClickHandler onPositionChange={onPositionChange} />
        {position && (
          <Marker
            position={[position.lat, position.lng]}
            icon={icon}
            draggable={true}
            eventHandlers={{
              async dragend(e) {
                const { lat, lng } = e.target.getLatLng();
                const label = await reverseGeocode(lat, lng);
                onPositionChange({ lat, lng }, label);
              },
            }}
          />
        )}
      </MapContainer>
    </div>
  );
}
