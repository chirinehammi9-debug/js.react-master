import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Armchair,
  BatteryCharging,
  Bath,
  Car,
  Clock,
  Coffee,
  CreditCard,
  Gauge,
  Heart,
  MapPin,
  Navigation,
  Pencil,
  PlugZap,
  ShoppingBag,
  Star,
  Trash2,
  Users,
  Utensils,
  Wifi,
  X,
  Zap
} from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { estimateCharge } from "../lib/charging.js";
import { distanceKm, mapsUrl } from "../lib/geo.js";
import { formatDistance, formatDuration, formatNumber, formatPrice } from "../lib/format.js";
import { useDialog } from "../hooks/useDialog.js";
import StatusBadge from "./StatusBadge.jsx";

const AMENITY_ICONS = {
  Parking: Car,
  Café: Coffee,
  "Wi-Fi": Wifi,
  Toilettes: Bath,
  Boutique: ShoppingBag,
  Restaurant: Utensils,
  Lounge: Armchair,
  "Paiement carte": CreditCard
};

export default function StationDrawer() {
  const {
    detailStation: station,
    closeStation,
    favorites,
    toggleFavorite,
    isAdmin,
    openStationForm,
    confirmAction,
    deleteStation,
    startCharging,
    activeSession,
    userLocation
  } = useApp();

  const panelRef = useDialog(Boolean(station), closeStation);
  const [battery, setBattery] = useState(60);
  const [startPercent, setStartPercent] = useState(20);
  const [targetPercent, setTargetPercent] = useState(80);

  useEffect(() => {
    setBattery(60);
    setStartPercent(20);
    setTargetPercent(80);
  }, [station?.id]);

  const estimate = useMemo(
    () =>
      station
        ? estimateCharge({
            batteryKwh: battery,
            startPercent,
            targetPercent,
            power: station.power,
            price: station.price
          })
        : null,
    [station, battery, startPercent, targetPercent]
  );

  if (!station) return null;

  const isFavorite = favorites.includes(station.id);
  const distance = userLocation ? distanceKm(userLocation, station) : NaN;
  const chargingHere = activeSession?.stationId === station.id;
  const canStart =
    station.status === "Disponible" &&
    !activeSession &&
    estimate &&
    estimate.target > estimate.start;

  const handleStart = () => {
    startCharging({
      station,
      batteryKwh: battery,
      startPercent,
      targetPercent
    });
  };

  const handleDelete = () => {
    confirmAction({
      title: "Supprimer cette borne ?",
      message: `La borne « ${station.name} » sera retirée du réseau. Cette action est irréversible.`,
      confirmLabel: "Supprimer la borne",
      tone: "danger",
      onConfirm: () => deleteStation(station.id)
    });
  };

  return createPortal(
    <div
      className="drawer-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeStation();
      }}
    >
      <aside
        ref={panelRef}
        className="station-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={`Fiche de la borne ${station.name}`}
        tabIndex={-1}
      >
        <div className="drawer-hero">
          <div className="drawer-hero-top">
            <span className="drawer-operator">
              <span className="operator-mark operator-green"><Zap size={17} /></span>
              {station.operator}
            </span>
            <div className="drawer-hero-actions">
              <button
                type="button"
                className={`favorite-btn ${isFavorite ? "is-favorite" : ""}`.trim()}
                onClick={() => toggleFavorite(station.id)}
                aria-pressed={isFavorite}
                aria-label={isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
              >
                <Heart size={18} fill={isFavorite ? "currentColor" : "none"} />
              </button>
              <button type="button" className="icon-btn" onClick={closeStation} aria-label="Fermer">
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="drawer-title">
            <h2>{station.name}</h2>
            <StatusBadge status={station.status} />
          </div>
          <p className="drawer-address">
            <MapPin size={14} /> {station.address}, {station.city}
          </p>

          <div className="drawer-rating">
            <span><Star size={14} fill="currentColor" /> {Number(station.rating).toFixed(1)}</span>
            <span>{station.reviews} avis</span>
            {Number.isFinite(distance) ? (
              <span><Navigation size={13} /> {formatDistance(distance)}</span>
            ) : null}
            <span><Clock size={13} /> {station.hours}</span>
          </div>
        </div>

        <div className="drawer-body">
          {chargingHere ? (
            <div className="inline-note inline-note-green">
              <BatteryCharging size={18} />
              <span>Une recharge est en cours sur cette borne. Suivez sa progression en bas de l'écran.</span>
            </div>
          ) : null}

          <div className="drawer-metrics">
            <div>
              <span className="metric-icon"><Zap size={15} /></span>
              <small>Puissance</small>
              <strong>{formatNumber(station.power)} kW</strong>
            </div>
            <div>
              <span className="metric-icon"><CreditCard size={15} /></span>
              <small>Tarif</small>
              <strong>{formatPrice(station.price)}/kWh</strong>
            </div>
            <div>
              <span className="metric-icon"><PlugZap size={15} /></span>
              <small>Connecteurs</small>
              <strong>{station.connectors.join(" · ")}</strong>
            </div>
            <div>
              <span className="metric-icon"><Users size={15} /></span>
              <small>Places libres</small>
              <strong>{station.spots}/{station.totalSpots}</strong>
            </div>
          </div>

          <section className="drawer-section">
            <h3>Équipements</h3>
            {station.amenities.length ? (
              <ul className="amenity-list">
                {station.amenities.map((amenity) => {
                  const Icon = AMENITY_ICONS[amenity] || PlugZap;
                  return (
                    <li key={amenity}>
                      <Icon size={15} />
                      {amenity}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="muted">Aucun équipement renseigné pour cette borne.</p>
            )}
          </section>

          <section className="drawer-section">
            <div className="section-heading-row">
              <h3>Calculer ma recharge</h3>
              <span className="estimate-badge">Estimation</span>
            </div>

            <label className="field">
              <span>Capacité de la batterie (kWh)</span>
              <input
                type="number"
                min="10"
                max="150"
                step="1"
                value={battery}
                onChange={(event) => setBattery(Number(event.target.value))}
              />
            </label>

            <div className="range-field">
              <div className="range-label">
                <span>Niveau actuel</span>
                <strong>{startPercent}%</strong>
              </div>
              <input
                type="range"
                min="0"
                max="95"
                step="5"
                value={startPercent}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  setStartPercent(value);
                  if (targetPercent <= value) setTargetPercent(Math.min(100, value + 5));
                }}
                aria-label="Niveau de batterie actuel"
              />
            </div>

            <div className="range-field">
              <div className="range-label">
                <span>Niveau souhaité</span>
                <strong>{targetPercent}%</strong>
              </div>
              <input
                type="range"
                min="5"
                max="100"
                step="5"
                value={targetPercent}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  setTargetPercent(value);
                  if (startPercent >= value) setStartPercent(Math.max(0, value - 5));
                }}
                aria-label="Niveau de batterie souhaité"
              />
            </div>

            <div className="estimate-grid">
              <div>
                <Gauge size={17} />
                <small>Énergie</small>
                <strong>{estimate.batteryEnergy.toFixed(1)} kWh</strong>
              </div>
              <div>
                <CreditCard size={17} />
                <small>Coût estimé</small>
                <strong>{formatPrice(estimate.cost)}</strong>
              </div>
              <div>
                <Clock size={17} />
                <small>Durée</small>
                <strong>{formatDuration(estimate.minutes)}</strong>
              </div>
            </div>
            <p className="fine-print">
              Estimation indicative avec 90 % de rendement. Le temps réel dépend de la courbe de charge du véhicule.
            </p>
          </section>

          {isAdmin ? (
            <section className="drawer-section admin-actions">
              <h3>Administration</h3>
              <div className="admin-action-row">
                <button type="button" className="btn btn-ghost" onClick={() => openStationForm(station)}>
                  <Pencil size={15} /> Modifier
                </button>
                <button type="button" className="btn btn-danger-soft" onClick={handleDelete}>
                  <Trash2 size={15} /> Supprimer
                </button>
              </div>
            </section>
          ) : null}
        </div>

        <div className="drawer-footer">
          <a
            className="btn btn-ghost"
            href={mapsUrl(station)}
            target="_blank"
            rel="noreferrer"
          >
            <Navigation size={16} /> Itinéraire
          </a>
          <button type="button" className="btn btn-primary" onClick={handleStart} disabled={!canStart}>
            <BatteryCharging size={16} />
            {activeSession ? "Recharge en cours" : "Démarrer la recharge"}
          </button>
        </div>
      </aside>
    </div>,
    document.body
  );
}
