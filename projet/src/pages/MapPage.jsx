import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  ArrowUpRight,
  Crosshair,
  Layers,
  MapPin,
  Navigation,
  Search,
  X,
  Zap
} from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { hasCoords } from "../lib/geo.js";
import { formatNumber, formatPrice } from "../lib/format.js";
import { STATUSES, STATUS_META } from "../data/constants.js";
import PageHeader from "../components/PageHeader.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import EmptyState from "../components/EmptyState.jsx";

const DEFAULT_CENTER = [34.1, 9.6];

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function MapPage() {
  const { stations, openStation, userLocation, locate, locating, locationError } = useApp();
  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(new Map());
  const userMarkerRef = useRef(null);

  const [status, setStatus] = useState("all");
  const [city, setCity] = useState("all");
  const [query, setQuery] = useState("");

  const cities = useMemo(
    () => [...new Set(stations.map((station) => station.city))].sort((a, b) => a.localeCompare(b, "fr")),
    [stations]
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return stations.filter((station) => {
      if (status !== "all" && station.status !== status) return false;
      if (city !== "all" && station.city !== city) return false;
      if (term && !`${station.name} ${station.city} ${station.address}`.toLowerCase().includes(term)) {
        return false;
      }
      return hasCoords(station);
    });
  }, [stations, status, city, query]);

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return undefined;

    const map = L.map(mapEl.current, {
      zoomControl: false,
      scrollWheelZoom: true
    }).setView(DEFAULT_CENTER, 7);

    L.control.zoom({ position: "bottomright" }).addTo(map);

    const streets = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19
    });

    const satellite = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      { attribution: "Tiles © Esri", maxZoom: 19 }
    );

    streets.addTo(map);
    L.control
      .layers({ Plan: streets, Satellite: satellite }, null, { position: "topright", collapsed: true })
      .addTo(map);

    mapRef.current = map;

    const handleResize = () => map.invalidateSize();
    window.addEventListener("resize", handleResize);
    const timer = window.setTimeout(() => map.invalidateSize(), 220);

    return () => {
      window.removeEventListener("resize", handleResize);
      window.clearTimeout(timer);
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current.clear();
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    filtered.forEach((station) => {
      const color = STATUS_META[station.status]?.color || "#0e9f6e";
      const icon = L.divIcon({
        className: "map-marker",
        html: `<span class="map-marker-pin" style="--marker-color:${color}"><span>⚡</span></span>`,
        iconSize: [38, 44],
        iconAnchor: [19, 42],
        popupAnchor: [0, -38]
      });

      const popup = `
        <div class="map-popup">
          <div class="map-popup-head">
            <strong>${escapeHtml(station.name)}</strong>
            <span class="map-popup-status" style="--marker-color:${color}">${escapeHtml(station.status)}</span>
          </div>
          <p class="map-popup-address">${escapeHtml(station.address)}, ${escapeHtml(station.city)}</p>
          <div class="map-popup-metrics">
            <span>⚡ ${formatNumber(station.power)} kW</span>
            <span>${formatPrice(station.price)} / kWh</span>
            <span>${station.spots}/${station.totalSpots} libres</span>
          </div>
          <button type="button" class="map-popup-btn" data-station-id="${station.id}">
            Ouvrir la fiche
          </button>
        </div>`;

      const marker = L.marker([station.lat, station.lng], { icon, title: station.name })
        .addTo(map)
        .bindPopup(popup, { closeButton: true, maxWidth: 280 });

      marker.on("popupopen", (event) => {
        const button = event.popup.getElement()?.querySelector("[data-station-id]");
        if (button) {
          button.addEventListener("click", () => openStation(Number(button.dataset.stationId)));
        }
      });

      markersRef.current.set(station.id, marker);
    });
  }, [filtered, openStation]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    userMarkerRef.current?.remove();
    userMarkerRef.current = null;

    if (!userLocation) return;

    const icon = L.divIcon({
      className: "map-user-marker",
      html: "<span></span>",
      iconSize: [26, 26],
      iconAnchor: [13, 13]
    });

    userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], {
      icon,
      zIndexOffset: 1200
    })
      .addTo(map)
      .bindPopup("<strong>Votre position</strong>");
  }, [userLocation]);

  useEffect(() => {
    if (!mapRef.current || !userLocation) return;
    mapRef.current.flyTo([userLocation.lat, userLocation.lng], 12, { duration: 1.1 });
  }, [userLocation]);

  const handleSelect = (station) => {
    mapRef.current?.flyTo([station.lat, station.lng], 14, { duration: 0.9 });
    markersRef.current.get(station.id)?.openPopup();
    openStation(station.id);
  };

  const resetFilters = () => {
    setStatus("all");
    setCity("all");
    setQuery("");
  };

  return (
    <div className="page map-page">
      <PageHeader
        eyebrow="Carte du réseau"
        title="Visualisez la Tunisie électrique"
        description="Chaque épingle représente une borne. Filtrez, explorez et ouvrez la fiche pour lancer une recharge."
      >
        <button type="button" className="btn btn-primary" onClick={locate} disabled={locating}>
          <Crosshair size={16} />
          {locating ? "Localisation…" : "Me localiser"}
        </button>
      </PageHeader>

      <section className="map-toolbar">
        <div className="filter-search map-search">
          <Search size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher une borne ou une ville…"
            aria-label="Rechercher sur la carte"
          />
          {query ? (
            <button type="button" className="icon-btn" onClick={() => setQuery("")} aria-label="Effacer">
              <X size={15} />
            </button>
          ) : null}
        </div>

        <div className="map-status-pills" role="group" aria-label="Filtrer par état">
          <button
            type="button"
            className={`map-pill ${status === "all" ? "is-active" : ""}`.trim()}
            onClick={() => setStatus("all")}
          >
            Toutes <span>{stations.length}</span>
          </button>
          {STATUSES.map((value) => (
            <button
              key={value}
              type="button"
              className={`map-pill map-pill-${STATUS_META[value].tone} ${
                status === value ? "is-active" : ""
              }`.trim()}
              onClick={() => setStatus(value)}
            >
              <span className="map-pill-dot" style={{ background: STATUS_META[value].color }} />
              {value}
              <span>{stations.filter((station) => station.status === value).length}</span>
            </button>
          ))}
        </div>

        <label className="map-city">
          <MapPin size={14} />
          <select value={city} onChange={(event) => setCity(event.target.value)} aria-label="Filtrer par ville">
            <option value="all">Toutes les villes</option>
            {cities.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </label>
      </section>

      <div className="map-layout">
        <aside className="map-list">
          <div className="map-list-head">
            <div>
              <strong>{filtered.length} borne{filtered.length > 1 ? "s" : ""}</strong>
              <small>Cliquez pour ouvrir la fiche</small>
            </div>
            <span className="map-list-legend">
              <span className="legend-dot" style={{ background: STATUS_META.Disponible.color }} /> dispo.
            </span>
          </div>

          <div className="map-list-scroll">
            {filtered.length ? (
              filtered.map((station) => (
                <button
                  key={station.id}
                  type="button"
                  className="map-list-item"
                  onClick={() => handleSelect(station)}
                >
                  <span
                    className="map-list-dot"
                    style={{ background: STATUS_META[station.status].color }}
                  />
                  <span className="map-list-text">
                    <strong>{station.name}</strong>
                    <small>
                      {station.city} · {formatNumber(station.power)} kW · {formatPrice(station.price)}/kWh
                    </small>
                  </span>
                  <ArrowUpRight size={15} />
                </button>
              ))
            ) : (
              <EmptyState
                icon={<Search size={20} />}
                title="Aucune borne"
                description="Aucun point ne correspond à ces filtres sur la carte."
                action={
                  <button type="button" className="btn btn-soft btn-sm" onClick={resetFilters}>
                    Réinitialiser
                  </button>
                }
              />
            )}
          </div>

          {locationError ? <p className="map-location-error">{locationError}</p> : null}

          <div className="map-list-foot">
            <Layers size={14} />
            <span>Plan ou satellite via le sélecteur de calques.</span>
          </div>
        </aside>

        <div className="map-canvas-wrap">
          <div ref={mapEl} className="map-canvas" aria-label="Carte interactive des bornes de recharge en Tunisie" />
          <div className="map-legend">
            {STATUSES.map((value) => (
              <span key={value}>
                <span style={{ background: STATUS_META[value].color }} />
                {value}
              </span>
            ))}
          </div>
          {userLocation ? (
            <div className="map-location-pill">
              <Navigation size={13} /> Position active
            </div>
          ) : null}
          <div className="map-hint">
            <Zap size={14} /> {stations.length} points de recharge référencés
          </div>
        </div>
      </div>
    </div>
  );
}
