"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useState } from "react";
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";

type LatLng = { lat: number; lng: number; name?: string };

type Props = {
  origin: LatLng | null;
  destination: LatLng | null;
  receiver: { lat: number; lng: number } | null;
  path: { lat: number; lng: number; recordedAt: string; speedKmh: number | null }[];
};

const hubIcon = L.divIcon({
  className: "",
  html: '<div style="background:#075f57;color:white;font-size:10px;font-weight:800;padding:4px 6px;border-radius:6px;box-shadow:0 1px 3px rgba(0,0,0,0.3)">HUB</div>',
  iconSize: [40, 22],
  iconAnchor: [20, 11]
});

const destIcon = L.divIcon({
  className: "",
  html: '<div style="background:#b42318;color:white;font-size:10px;font-weight:800;padding:4px 6px;border-radius:6px;box-shadow:0 1px 3px rgba(0,0,0,0.3)">DEST</div>',
  iconSize: [44, 22],
  iconAnchor: [22, 11]
});

const truckIcon = L.divIcon({
  className: "",
  html: '<div style="background:#0f7a6f;color:white;font-size:14px;padding:6px 8px;border-radius:50%;box-shadow:0 0 0 4px rgba(15,122,111,0.25);">TRUCK</div>',
  iconSize: [34, 34],
  iconAnchor: [17, 17]
});

function FitBounds({ points }: { points: LatLng[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [40, 40] });
  }, [map, points]);
  return null;
}

export function TrackMap({ origin, destination, receiver, path }: Props) {
  const [animIndex, setAnimIndex] = useState(0);

  const points = useMemo(() => {
    const arr: LatLng[] = [];
    if (origin) arr.push(origin);
    if (destination) arr.push(destination);
    if (receiver) arr.push({ ...receiver });
    path.forEach((p) => arr.push({ lat: p.lat, lng: p.lng }));
    return arr;
  }, [origin, destination, receiver, path]);

  useEffect(() => {
    if (path.length < 2) {
      setAnimIndex(0);
      return;
    }
    let idx = 0;
    setAnimIndex(0);
    const t = setInterval(() => {
      idx = (idx + 1) % path.length;
      setAnimIndex(idx);
    }, 600);
    return () => clearInterval(t);
  }, [path]);

  const center: [number, number] =
    points.length > 0 ? [points[0].lat, points[0].lng] : [30.3753, 69.3451];

  const driver = path[animIndex];

  return (
    <MapContainer center={center} zoom={6} style={{ height: 540, width: "100%" }} scrollWheelZoom>
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds points={points} />

      {origin && (
        <Marker position={[origin.lat, origin.lng]} icon={hubIcon}>
          <Popup>Origin hub: {origin.name}</Popup>
        </Marker>
      )}
      {destination && (
        <Marker position={[destination.lat, destination.lng]} icon={destIcon}>
          <Popup>Destination hub: {destination.name}</Popup>
        </Marker>
      )}
      {receiver && (
        <CircleMarker
          center={[receiver.lat, receiver.lng]}
          radius={6}
          pathOptions={{ color: "#b45309", fillColor: "#b45309", fillOpacity: 0.9 }}
        >
          <Popup>Receiver address</Popup>
        </CircleMarker>
      )}

      {path.length > 1 && (
        <Polyline
          positions={path.map((p) => [p.lat, p.lng] as [number, number])}
          pathOptions={{ color: "#0f7a6f", weight: 3, opacity: 0.7 }}
        />
      )}

      {driver && (
        <Marker position={[driver.lat, driver.lng]} icon={truckIcon}>
          <Popup>
            <div className="text-xs">
              <div>{new Date(driver.recordedAt).toLocaleString()}</div>
              {driver.speedKmh !== null && <div>{driver.speedKmh.toFixed(0)} km/h</div>}
            </div>
          </Popup>
        </Marker>
      )}
    </MapContainer>
  );
}
