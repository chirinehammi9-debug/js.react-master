import {
  ArrowUpRight,
  Coins,
  Heart,
  MapPin,
  Navigation,
  PlugZap,
  Star,
  Zap
} from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { formatDistance, formatNumber, formatPrice } from "../lib/format.js";
import StatusBadge from "./StatusBadge.jsx";

export default function StationCard({ station, distance, compact = false }) {
  const { favorites, toggleFavorite, openStation } = useApp();
  const isFavorite = favorites.includes(station.id);
  const free = Number(station.spots) || 0;
  const total = Number(station.totalSpots) || 1;

  return (
    <article className={`station-card ${compact ? "station-card-compact" : ""}`.trim()}>
      <div className="station-top">
        <div className="operator">
          <span className={`operator-mark operator-${station.status === "Hors service" ? "muted" : "green"}`}>
            <Zap size={17} />
          </span>
          <span className="operator-text">
            <span className="operator-name">{station.operator}</span>
            <span className="operator-city">
              <MapPin size={11} /> {station.city}
            </span>
          </span>
        </div>
        <button
          type="button"
          className={`favorite-btn ${isFavorite ? "is-favorite" : ""}`.trim()}
          onClick={() => toggleFavorite(station.id)}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? `Retirer ${station.name} des favoris` : `Ajouter ${station.name} aux favoris`}
          title={isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
        >
          <Heart size={17} fill={isFavorite ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="station-heading">
        <h3>{station.name}</h3>
        <StatusBadge status={station.status} />
      </div>

      <p className="station-address">
        <MapPin size={13} />
        <span>{station.address}</span>
      </p>

      <div className="station-metrics">
        <div>
          <span className="metric-icon"><Zap size={14} /></span>
          <span><strong>{formatNumber(station.power)}</strong> kW</span>
        </div>
        <div>
          <span className="metric-icon"><PlugZap size={14} /></span>
          <span>{station.connector}</span>
        </div>
        <div>
          <span className="metric-icon"><Coins size={14} /></span>
          <span><strong>{formatPrice(station.price)}</strong>/kWh</span>
        </div>
      </div>

      <div className="station-meta">
        <span className="rating">
          <Star size={13} fill="currentColor" /> {Number(station.rating).toFixed(1)}
          <small>({station.reviews})</small>
        </span>
        <span className={`spots ${free === 0 ? "spots-full" : ""}`.trim()}>
          {free}/{total} libre{free > 1 ? "s" : ""}
        </span>
        {Number.isFinite(distance) ? (
          <span className="distance">
            <Navigation size={12} /> {formatDistance(distance)}
          </span>
        ) : null}
      </div>

      <div className="station-actions">
        <button type="button" className="btn btn-soft btn-sm" onClick={() => openStation(station.id)}>
          Voir la fiche
          <ArrowUpRight size={15} />
        </button>
        <span className="station-hours">{station.hours}</span>
      </div>
    </article>
  );
}
