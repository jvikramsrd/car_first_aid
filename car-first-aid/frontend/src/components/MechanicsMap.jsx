import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Leaflet guesses its icon URLs from its stylesheet, which bundling breaks.
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow
});

const MechanicsMap = ({ userLocation, mechanics, onSelectMechanic }) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const onSelectRef = useRef(onSelectMechanic);

  useEffect(() => {
    onSelectRef.current = onSelectMechanic;
  }, [onSelectMechanic]);

  useEffect(() => {
    const map = L.map(containerRef.current).setView([0, 0], 2);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => map.remove();
  }, []);

  useEffect(() => {
    const layer = layerRef.current;
    layer.clearLayers();
    const points = [];

    if (userLocation) {
      const point = [userLocation.latitude, userLocation.longitude];
      points.push(point);
      L.circleMarker(point, { radius: 9, color: "#fff", weight: 3, fillColor: "#2563eb", fillOpacity: 1 })
        .bindTooltip("Your location")
        .addTo(layer);
    }

    mechanics.forEach((mechanic) => {
      const [longitude, latitude] = mechanic.location.coordinates;
      points.push([latitude, longitude]);
      // A DOM node rather than an HTML string, so names cannot inject markup.
      const label = document.createElement("span");
      label.textContent = mechanic.name;
      L.marker([latitude, longitude], { alt: mechanic.name })
        .bindTooltip(label)
        .on("click", () => onSelectRef.current(mechanic))
        .addTo(layer);
    });

    if (points.length > 0) {
      mapRef.current.fitBounds(L.latLngBounds(points).pad(0.2), { maxZoom: 13 });
    }
  }, [userLocation, mechanics]);

  // "isolate" keeps Leaflet's high z-indexes below the navbar and dialogs.
  return <div ref={containerRef} className="isolate w-full h-full" />;
};

export default MechanicsMap;
