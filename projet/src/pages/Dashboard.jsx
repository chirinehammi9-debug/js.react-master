import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BatteryCharging,
  Building2,
  CalendarDays,
  Coins,
  Compass,
  Crosshair,
  Gauge,
  History,
  Leaf,
  MapPin,
  Navigation,
  PlugZap,
  Sparkles,
  Star,
  TrendingUp,
  Zap
} from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { formatDateTime, formatDistance, formatNumber, formatPrice } from "../lib/format.js";
import StatCard from "../components/StatCard.jsx";
import StationCard from "../components/StationCard.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { STATUS_META } from "../data/constants.js";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Bonjour";
  if (hour < 18) return "Bon après-midi";
  return "Bonsoir";
}

const LONG_DATE = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long"
});

export default function Dashboard() {
  const {
    stations,
    currentUser,
    favoriteStations,
    stats,
    history,
    historyStats,
    nearest,
    userLocation,
    locate,
    locating,
    locationError,
    openStation,
    activeSession
  } = useApp();

  const firstName = String(currentUser?.name || "Conducteur").trim().split(/\s+/)[0];
  const featured = stations.filter((station) => station.featured).slice(0, 3);
  const showcase = featured.length
    ? featured
    : [...stations].sort((a, b) => b.rating - a.rating).slice(0, 3);

  const statusRows = ["Disponible", "Occupée", "Hors service"].map((status) => ({
    status,
    count: stations.filter((station) => station.status === status).length,
    color: STATUS_META[status].color
  }));

  const recentHistory = history.slice(0, 4);

  return (
    <div className="page dashboard-page">
      <section className="dashboard-hero">
        <div className="dashboard-hero-main">
          <span className="hero-badge">
            <Leaf size={13} /> Réseau national · Tunisie
          </span>
          <h1 className="hero-title">
            {greeting()}, {firstName}.
            <br />
            <span>Votre prochaine recharge est à portée.</span>
          </h1>
          <p className="hero-lead">
            {stats.available} bornes disponibles sur {stats.total}, réparties dans{" "}
            {stats.cities} villes. Planifiez votre trajet et gardez l&apos;esprit tranquille.
          </p>

          <div className="hero-actions">
            <Link to="/bornes" className="btn btn-primary">
              <Compass size={17} /> Explorer les bornes
            </Link>
            <Link to="/carte" className="btn btn-ghost">
              <Navigation size={17} /> Ouvrir la carte
            </Link>
          </div>

          <div className="hero-mini-stats">
            <div>
              <strong>{stats.availabilityRate}%</strong>
              <span>taux de disponibilité</span>
            </div>
            <div>
              <strong>{formatNumber(stats.totalPower)} kW</strong>
              <span>puissance cumulée</span>
            </div>
            <div>
              <strong>{formatPrice(stats.avgPrice)}</strong>
              <span>tarif moyen / kWh</span>
            </div>
          </div>
        </div>

        <aside className="hero-nearest">
          <div className="hero-nearest-head">
            <span className="hero-nearest-label">
              <Crosshair size={14} /> Borne la plus proche
            </span>
            <span className="hero-nearest-date">
              <CalendarDays size={13} /> {LONG_DATE.format(new Date())}
            </span>
          </div>

          {nearest ? (
            <>
              <div className="nearest-card">
                <div className="nearest-top">
                  <span className="operator-mark operator-green">
                    <Zap size={17} />
                  </span>
                  <div>
                    <strong>{nearest.station.name}</strong>
                    <span>
                      <MapPin size={12} /> {nearest.station.city}
                    </span>
                  </div>
                  <StatusBadge status={nearest.station.status} />
                </div>
                <div className="nearest-metrics">
                  <span>
                    <Navigation size={14} /> {formatDistance(nearest.km)}
                  </span>
                  <span>
                    <Zap size={14} /> {formatNumber(nearest.station.power)} kW
                  </span>
                  <span>
                    <Coins size={14} /> {formatPrice(nearest.station.price)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-lime btn-block"
                onClick={() => openStation(nearest.station.id)}
              >
                Voir la fiche de la borne <ArrowUpRight size={16} />
              </button>
            </>
          ) : (
            <div className="nearest-empty">
              <span className="nearest-empty-icon">
                <Compass size={22} />
              </span>
              <strong>Activez votre position</strong>
              <p>
                {locationError ||
                  "Autorisez la géolocalisation pour voir la borne la plus proche de vous."}
              </p>
              <button
                type="button"
                className="btn btn-lime btn-block"
                onClick={locate}
                disabled={locating}
              >
                <Crosshair size={15} />
                {locating ? "Localisation…" : "Me localiser"}
              </button>
              {!userLocation ? (
                <Link to="/carte" className="hero-nearest-link">
                  Ou parcourir la carte <ArrowRight size={13} />
                </Link>
              ) : null}
            </div>
          )}
        </aside>
      </section>

      <div className="stats-grid">
        <StatCard
          icon={<Zap size={18} />}
          label="Bornes disponibles"
          value={stats.available}
          hint={`sur ${stats.total} points de recharge`}
          tone="green"
        />
        <StatCard
          icon={<MapPin size={18} />}
          label="Villes couvertes"
          value={stats.cities}
          hint="du nord au sud du pays"
          tone="blue"
        />
        <StatCard
          icon={<Gauge size={18} />}
          label="Puissance du réseau"
          value={`${formatNumber(stats.totalPower)} kW`}
          hint="cumulée sur toutes les bornes"
          tone="lime"
        />
        <StatCard
          icon={<Coins size={18} />}
          label="Tarif moyen"
          value={formatPrice(stats.avgPrice)}
          hint="par kilowattheure"
          tone="amber"
        />
      </div>

      <div className="dashboard-split">
        <section className="panel">
          <header className="panel-head">
            <div>
              <p className="eyebrow">Sélection</p>
              <h2>Bornes à la une</h2>
            </div>
            <Link to="/bornes" className="text-link">
              Tout voir <ArrowRight size={14} />
            </Link>
          </header>

          <div className="station-grid station-grid-compact">
            {showcase.map((station) => (
              <StationCard key={station.id} station={station} compact />
            ))}
          </div>
        </section>

        <aside className="dashboard-side">
          <section className="panel network-panel">
            <header className="panel-head">
              <div>
                <p className="eyebrow">Temps réel</p>
                <h2>État du réseau</h2>
              </div>
              <span className="live-pill">
                <span /> Live
              </span>
            </header>

            <div className="network-gauge">
              <div
                className="gauge-ring"
                style={{
                  background: `conic-gradient(var(--green) 0 ${stats.availabilityRate}%, var(--surface-3) ${stats.availabilityRate}% 100%)`
                }}
                role="img"
                aria-label={`${stats.availabilityRate} % des bornes disponibles`}
              >
                <div className="gauge-center">
                  <strong>{stats.availabilityRate}%</strong>
                  <span>disponibles</span>
                </div>
              </div>
              <div className="gauge-legend">
                {statusRows.map((row) => (
                  <div key={row.status} className="gauge-legend-row">
                    <span className="gauge-dot" style={{ background: row.color }} />
                    <span>{row.status}</span>
                    <strong>{row.count}</strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="network-bars">
              {statusRows.map((row) => (
                <div key={row.status} className="bar-row">
                  <span className="bar-label">{row.status}</span>
                  <span className="bar-track">
                    <span
                      className="bar-fill"
                      style={{
                        width: `${stats.total ? (row.count / stats.total) * 100 : 0}%`,
                        background: row.color
                      }}
                    />
                  </span>
                  <span className="bar-value">{row.count}</span>
                </div>
              ))}
            </div>

            <div className="network-footer">
              <span>
                <TrendingUp size={14} /> {stats.occupied} bornes en cours d&apos;utilisation
              </span>
              <Link to="/statistiques" className="text-link">
                Statistiques <ArrowUpRight size={13} />
              </Link>
            </div>
          </section>

          <section className="panel quick-panel">
            <header className="panel-head">
              <div>
                <p className="eyebrow">Raccourcis</p>
                <h2>Votre espace</h2>
              </div>
            </header>
            <div className="quick-links">
              <Link to="/sessions" className="quick-link">
                <span className="quick-link-icon">
                  <History size={17} />
                </span>
                <span>
                  <strong>Mes recharges</strong>
                  <small>{historyStats.sessions} session(s) enregistrée(s)</small>
                </span>
                <ArrowUpRight size={15} />
              </Link>
              <Link to="/favoris" className="quick-link">
                <span className="quick-link-icon">
                  <Star size={17} />
                </span>
                <span>
                  <strong>Mes favoris</strong>
                  <small>{favoriteStations.length} borne(s) sauvegardée(s)</small>
                </span>
                <ArrowUpRight size={15} />
              </Link>
              <Link to="/profil" className="quick-link">
                <span className="quick-link-icon">
                  <Sparkles size={17} />
                </span>
                <span>
                  <strong>Mon profil</strong>
                  <small>Préférences et sécurité</small>
                </span>
                <ArrowUpRight size={15} />
              </Link>
            </div>
          </section>
        </aside>
      </div>

      {activeSession ? (
        <section className="panel active-banner">
          <span className="active-banner-icon">
            <BatteryCharging size={20} />
          </span>
          <div>
            <strong>Recharge en cours à {activeSession.stationName}</strong>
            <p>
              Objectif {activeSession.targetPercent}% · Suivez la progression en temps réel
              dans le widget en bas de l&apos;écran.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => openStation(activeSession.stationId)}
          >
            Voir la borne
          </button>
        </section>
      ) : null}

      <section className="panel">
        <header className="panel-head">
          <div>
            <p className="eyebrow">Journal</p>
            <h2>Dernières recharges</h2>
          </div>
          <Link to="/sessions" className="text-link">
            Historique complet <ArrowRight size={14} />
          </Link>
        </header>

        {recentHistory.length ? (
          <div className="history-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Borne</th>
                  <th>Date</th>
                  <th>Énergie</th>
                  <th>Coût</th>
                  <th>Batterie</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {recentHistory.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <span className="table-station">
                        <span className="table-station-icon">
                          <PlugZap size={14} />
                        </span>
                        <span>
                          <strong>{entry.stationName}</strong>
                          <small>{entry.city}</small>
                        </span>
                      </span>
                    </td>
                    <td>{formatDateTime(entry.endedAt || entry.startedAt)}</td>
                    <td>{formatNumber(entry.energyKwh, 1)} kWh</td>
                    <td>{formatPrice(entry.cost)}</td>
                    <td>
                      {entry.startPercent}% → {entry.endPercent}%
                    </td>
                    <td className="table-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => openStation(entry.stationId)}
                        aria-label={`Voir ${entry.stationName}`}
                      >
                        <ArrowUpRight size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={<BatteryCharging size={22} />}
            title="Aucune recharge enregistrée"
            description="Lancez votre première recharge depuis la fiche d'une borne pour voir apparaître votre historique ici."
            action={
              <Link to="/bornes" className="btn btn-primary btn-sm">
                Trouver une borne <ArrowRight size={14} />
              </Link>
            }
          />
        )}
      </section>

      <section className="dashboard-footer-band">
        <div>
          <Building2 size={18} />
          <span>
            <strong>{stats.total}</strong> points de recharge référencés
          </span>
        </div>
        <div>
          <BarChart3 size={18} />
          <span>
            <strong>{formatNumber(historyStats.energy, 1)}</strong> kWh rechargés
          </span>
        </div>
        <div>
          <Coins size={18} />
          <span>
            <strong>{formatPrice(historyStats.spent)}</strong> dépensés
          </span>
        </div>
      </section>
    </div>
  );
}
