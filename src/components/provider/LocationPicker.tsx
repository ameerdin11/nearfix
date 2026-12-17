"use client";

import {
  CircleMarker,
  MapContainer,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { useEffect } from "react";

type Coordinates = [longitude: number, latitude: number];

type LocationPickerProps = {
  coordinates: Coordinates;
  onChange: (coordinates: Coordinates) => void;
};

const pakistanCenter: [number, number] = [31.5204, 74.3587];

function MapClickHandler({ onChange }: Pick<LocationPickerProps, "onChange">) {
  useMapEvents({
    click(event) {
      onChange([event.latlng.lng, event.latlng.lat]);
    },
  });

  return null;
}

function MapCenter({ coordinates }: Pick<LocationPickerProps, "coordinates">) {
  const map = useMap();
  const [longitude, latitude] = coordinates;
  const isPakistanCoordinate =
    longitude >= 60 && longitude <= 78 && latitude >= 23 && latitude <= 37;

  useEffect(() => {
    if (isPakistanCoordinate) {
      map.setView([latitude, longitude]);
    }
  }, [isPakistanCoordinate, latitude, longitude, map]);

  return null;
}

export default function LocationPicker({
  coordinates,
  onChange,
}: LocationPickerProps) {
  const [longitude, latitude] = coordinates;
  const hasLocation =
    longitude >= 60 && longitude <= 78 && latitude >= 23 && latitude <= 37;
  const center: [number, number] = hasLocation
    ? [latitude, longitude]
    : pakistanCenter;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-300">
      <MapContainer center={center} zoom={hasLocation ? 11 : 5} className="h-72 w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler onChange={onChange} />
        <MapCenter coordinates={coordinates} />
        {hasLocation && (
          <CircleMarker center={[latitude, longitude]} radius={9} />
        )}
      </MapContainer>
    </div>
  );
}
