import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowDownUp,
  Download,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
  Zap
} from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { CONNECTORS, POWER_OPTIONS, SORT_OPTIONS, STATUSES } from "../data/constants.js";
import { distanceKm } from "../lib/geo.js";
import { formatNumber } from "../lib/format.js";
import { stationsToCsv } from "../lib/export.js";
import PageHeader from "../components/PageHeader.jsx";
import StationCard from "../components/StationCard.jsx";
import EmptyState from "../components/EmptyState.jsx";

const DEFAULT_FILTERS = {
  query: "",
  status: "all",
  city: "all",
  connector: "all",
  power: "all",
  sort: "recommended"
};

function matchesPower(power, filter) {
  const value = Number(power) || 0;
  switch (filter) {
    case "11":
      return value <= 11;
    case "22":
      return value > 11 && value <= 22;
    case "50":
      return value > 22 && value <= 50;
    case "60":
      return value > 50;
    default:
      return true;
  }
}

export default function Stations() {
  const { stations, isAdmin, openStationForm, userLocation } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  useEffect(() => {
    const q = searchParams.get("q") || "";
    setFilters((previous) => ({ ...previous, query: q }));
  }, [searchParams]);

  const cities = useMemo(
    () => [...new Set(stations.map((station) => station.city))].sort((a, b) => a.localeCompare(b, "fr")),
    [stations]
  );

  const operators = useMemo(
    () => [...new Set(stations.map((station) => station.operator))],
    [stations]
  );

  const update = (key, value) => setFilters((previous) => ({ ...previous, [key]: value }));

  const reset = () => {
    setFilters(DEFAULT_FILTERS);
    if (searchParams.toString()) setSearchParams({}, { replace: true });
  };

  const filtered = useMemo(() => {
    const term = filters.query.trim().toLowerCase();

    const list = stations.filter((station) => {
      const haystack = `${station.name} ${station.city} ${station.address} ${station.operator}`.toLowerCase();
      if (term && !haystack.includes(term)) return false;
      if (filters.status !== "all" && station.status !== filters.status) return false;
      if (filters.city !== "all" && station.city !== filters.city) return false;
      if (filters.connector !== "all" && !station.connectors.includes(filters.connector)) return false;
      if (!matchesPower(station.power, filters.power)) return false;
      return true;
    });

    const withDistance = (station) =>
      userLocation ? distanceKm(userLocation, station) : Number.POSITIVE_INFINITY;

    return [...list].sort((a, b) => {
      switch (filters.sort) {
        case "distance":
          return withDistance(a) - withDistance(b);
        case "price":
          return a.price - b.price;
        case "power":
          return b.power - a.power;
        case "rating":
          return b.rating - a.rating;
        default: {
          const score = (station) =>
            (station.featured ? 2 : 0) +
            (station.status === "Disponible" ? 1 : 0) +
            station.rating / 10;
          return score(b) - score(a);
        }
      }
    });
  }, [stations, filters, userLocation]);

  const activeFilterCount = [
    filters.status !== "all",
    filters.city !== "all",
    filters.connector !== "all",
    filters.power !== "all",
    Boolean(filters.query)
  ].filter(Boolean).length;

  const availableCount = filtered.filter((station) => station.status === "Disponible").length;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Explorer"
        title="Bornes de recharge"
        description={`${stations.length} points de recharge dans ${cities.length} villes. Filtrez selon votre véhicule et votre trajet.`}
      >
        {isAdmin ? (
          <button type="button" className="btn btn-primary" onClick={() => openStationForm()}>
            <Plus size={16} /> Ajouter une borne
          </button>
        ) : null}
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => stationsToCsv(filtered)}
          disabled={!filtered.length}
        >
          <Download size={16} /> Exporter CSV
        </button>
      </PageHeader>

      <section className="filter-panel">
        <div className="filter-search">
          <Search size={17} />
          <input
            value={filters.query}
            onChange={(event) => update("query", event.target.value)}
            placeholder="Rechercher par nom, ville, opérateur…"
            aria-label="Rechercher une borne"
          />
          {filters.query ? (
            <button
              type="button"
              className="icon-btn"
              onClick={() => update("query", "")}
              aria-label="Effacer la recherche"
            >
              <X size={15} />
            </button>
          ) : null}
        </div>

        <div className="filter-grid">
          <label className="filter-field">
            <span>
              <MapPin size={13} /> Ville
            </span>
            <select value={filters.city} onChange={(event) => update("city", event.target.value)}>
              <option value="all">Toutes les villes</option>
              {cities.map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          </label>

          <label className="filter-field">
            <span>
              <Zap size={13} /> État
            </span>
            <select value={filters.status} onChange={(event) => update("status", event.target.value)}>
              <option value="all">Tous les états</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>

          <label className="filter-field">
            <span>
              <SlidersHorizontal size={13} /> Connecteur
            </span>
            <select
              value={filters.connector}
              onChange={(event) => update("connector", event.target.value)}
            >
              <option value="all">Tous les connecteurs</option>
              {CONNECTORS.map((connector) => (
                <option key={connector} value={connector}>{connector}</option>
              ))}
            </select>
          </label>

          <label className="filter-field">
            <span>
              <Zap size={13} /> Puissance
            </span>
            <select value={filters.power} onChange={(event) => update("power", event.target.value)}>
              {POWER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>

          <label className="filter-field">
            <span>
              <ArrowDownUp size={13} /> Trier par
            </span>
            <select value={filters.sort} onChange={(event) => update("sort", event.target.value)}>
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="btn btn-ghost filter-reset"
            onClick={reset}
            disabled={!activeFilterCount}
          >
            <RotateCcw size={15} /> Réinitialiser
          </button>
        </div>

        <div className="filter-foot">
          <span>
            <strong>{filtered.length}</strong> borne{filtered.length > 1 ? "s" : ""} affichée
            {filtered.length > 1 ? "s" : ""} · <strong>{availableCount}</strong> disponible
            {availableCount > 1 ? "s" : ""}
          </span>
          <div className="filter-chips">
            {operators.slice(0, 6).map((operator) => (
              <button
                key={operator}
                type="button"
                className={`filter-chip ${
                  filters.query === operator ? "is-active" : ""
                }`.trim()}
                onClick={() =>
                  update("query", filters.query === operator ? "" : operator)
                }
              >
                {operator}
              </button>
            ))}
          </div>
        </div>
      </section>

      {filtered.length ? (
        <div className="station-grid">
          {filtered.map((station) => (
            <StationCard
              key={station.id}
              station={station}
              distance={userLocation ? distanceKm(userLocation, station) : undefined}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Search size={22} />}
          title="Aucune borne ne correspond"
          description="Essayez d'élargir vos filtres ou de rechercher une autre ville du réseau."
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={reset}>
              <RotateCcw size={14} /> Réinitialiser les filtres
            </button>
          }
        />
      )}

      <p className="results-note">
        {userLocation
          ? "Les distances sont calculées depuis votre dernière position connue."
          : `Astuce : ${formatNumber(stations.length)} bornes réparties sur tout le territoire — activez la localisation pour trier par distance.`}
      </p>
    </div>
  );
}
