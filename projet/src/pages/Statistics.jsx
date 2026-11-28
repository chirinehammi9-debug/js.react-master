import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  BarChart3,
  BatteryCharging,
  Building2,
  Coins,
  Download,
  Gauge,
  MapPin,
  PlugZap,
  TrendingUp,
  Zap
} from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { CONNECTORS, STATUS_META } from "../data/constants.js";
import { stationsToCsv } from "../lib/export.js";
import { formatNumber, formatPrice } from "../lib/format.js";
import PageHeader from "../components/PageHeader.jsx";
import StatCard from "../components/StatCard.jsx";
import EmptyState from "../components/EmptyState.jsx";

const POWER_BUCKETS = [
  { label: "≤ 11 kW", min: 0, max: 11 },
  { label: "12–22 kW", min: 11.01, max: 22 },
  { label: "23–50 kW", min: 22.01, max: 50 },
  { label: "51–100 kW", min: 50.01, max: 100 },
  { label: "> 100 kW", min: 100.01, max: Infinity }
];

export default function Statistics() {
  const { stations, stats, history, historyStats } = useApp();

  const cityRows = useMemo(() => {
    const counts = new Map();
    stations.forEach((station) => {
      counts.set(station.city, (counts.get(station.city) || 0) + 1);
    });
    return [...counts.entries()]
      .map(([city, count]) => ({
        city,
        count,
        available: stations.filter(
          (station) => station.city === city && station.status === "Disponible"
        ).length
      }))
      .sort((a, b) => b.count - a.count);
  }, [stations]);

  const maxCity = Math.max(1, ...cityRows.map((row) => row.count));

  const operatorRows = useMemo(() => {
    const map = new Map();
    stations.forEach((station) => {
      const current = map.get(station.operator) || {
        operator: station.operator,
        count: 0,
        priceSum: 0,
        available: 0
      };
      current.count += 1;
      current.priceSum += Number(station.price) || 0;
      if (station.status === "Disponible") current.available += 1;
      map.set(station.operator, current);
    });
    return [...map.values()]
      .map((row) => ({
        ...row,
        avgPrice: row.priceSum / row.count
      }))
      .sort((a, b) => b.count - a.count);
  }, [stations]);

  const maxOperator = Math.max(1, ...operatorRows.map((row) => row.count));

  const connectorRows = useMemo(
    () =>
      CONNECTORS.map((connector) => ({
        connector,
        count: stations.filter((station) => station.connectors.includes(connector)).length
      })),
    [stations]
  );

  const powerRows = useMemo(
    () =>
      POWER_BUCKETS.map((bucket) => ({
        ...bucket,
        count: stations.filter(
          (station) => station.power >= bucket.min && station.power <= bucket.max
        ).length
      })),
    [stations]
  );

  const maxPowerBucket = Math.max(1, ...powerRows.map((row) => row.count));

  const priceRows = useMemo(() => {
    const prices = stations.map((station) => Number(station.price) || 0);
    if (!prices.length) return { min: 0, max: 0, avg: 0 };
    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
      avg: prices.reduce((sum, value) => sum + value, 0) / prices.length
    };
  }, [stations]);

  const statusRows = useMemo(
    () =>
      ["Disponible", "Occupée", "Hors service"].map((status) => ({
        status,
        count: stations.filter((station) => station.status === status).length,
        color: STATUS_META[status].color
      })),
    [stations]
  );

  const availability = stats.availabilityRate;
  let cursor = 0;
  const donutStops = statusRows
    .map((row) => {
      const start = cursor;
      const share = stations.length ? (row.count / stations.length) * 100 : 0;
      cursor += share;
      return `${row.color} ${start}% ${cursor}%`;
    })
    .join(", ");

  const avgSessionCost = historyStats.sessions
    ? historyStats.spent / historyStats.sessions
    : 0;
  const avgKwhPrice = historyStats.energy ? historyStats.spent / historyStats.energy : 0;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Analyse du réseau"
        title="Statistiques"
        description="Une lecture claire de la couverture, des tarifs et de votre usage personnel du réseau."
      >
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => stationsToCsv(stations)}
        >
          <Download size={16} /> Exporter les données
        </button>
      </PageHeader>

      <div className="stats-grid">
        <StatCard
          icon={<Zap size={18} />}
          label="Bornes du réseau"
          value={stats.total}
          hint={`${stats.available} disponibles · ${stats.occupied} occupées`}
          tone="green"
        />
        <StatCard
          icon={<Gauge size={18} />}
          label="Disponibilité"
          value={`${availability}%`}
          hint={`${stats.outOfService} borne(s) hors service`}
          tone="lime"
        />
        <StatCard
          icon={<BatteryCharging size={18} />}
          label="Énergie rechargée"
          value={`${formatNumber(historyStats.energy, 1)} kWh`}
          hint={`${historyStats.sessions} session(s) personnelle(s)`}
          tone="blue"
        />
        <StatCard
          icon={<Coins size={18} />}
          label="Dépenses cumulées"
          value={formatPrice(historyStats.spent)}
          hint={`≈ ${formatPrice(avgSessionCost)} par session`}
          tone="amber"
        />
      </div>

      <div className="stats-layout">
        <section className="panel">
          <header className="panel-head">
            <div>
              <p className="eyebrow">Couverture</p>
              <h2>Bornes par ville</h2>
            </div>
            <span className="panel-meta">
              <MapPin size={13} /> {stats.cities} villes
            </span>
          </header>

          <div className="chart-rows">
            {cityRows.map((row) => (
              <div key={row.city} className="chart-row">
                <span className="chart-label">{row.city}</span>
                <span className="chart-track">
                  <span
                    className="chart-fill"
                    style={{ width: `${(row.count / maxCity) * 100}%` }}
                  >
                    {row.count}
                  </span>
                </span>
                <span className="chart-note">
                  {row.available}/{row.count} dispo.
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <header className="panel-head">
            <div>
              <p className="eyebrow">Fiabilité</p>
              <h2>État des bornes</h2>
            </div>
            <span className="live-pill">
              <span /> Live
            </span>
          </header>

          <div className="donut-wrap">
            <div
              className="donut-chart"
              style={{ background: `conic-gradient(${donutStops})` }}
              role="img"
              aria-label="Répartition des bornes par état"
            >
              <div className="donut-center">
                <strong>{availability}%</strong>
                <span>disponibles</span>
              </div>
            </div>

            <ul className="donut-legend">
              {statusRows.map((row) => (
                <li key={row.status}>
                  <span className="gauge-dot" style={{ background: row.color }} />
                  <span>{row.status}</span>
                  <strong>{row.count}</strong>
                  <small>
                    {stations.length ? Math.round((row.count / stations.length) * 100) : 0}%
                  </small>
                </li>
              ))}
            </ul>
          </div>

          <div className="insight-strip">
            <TrendingUp size={16} />
            <span>
              Le réseau couvre <strong>{stats.cities} villes</strong> avec une puissance cumulée
              de <strong>{formatNumber(stats.totalPower)} kW</strong>.
            </span>
          </div>
        </section>

        <section className="panel">
          <header className="panel-head">
            <div>
              <p className="eyebrow">Acteurs</p>
              <h2>Répartition par opérateur</h2>
            </div>
          </header>

          <div className="operator-list">
            {operatorRows.map((row) => (
              <div key={row.operator} className="operator-row">
                <div className="operator-row-head">
                  <span className="operator-row-name">
                    <Building2 size={14} /> {row.operator}
                  </span>
                  <span className="operator-row-count">
                    {row.count} borne{row.count > 1 ? "s" : ""}
                  </span>
                </div>
                <div className="operator-row-bar">
                  <span style={{ width: `${(row.count / maxOperator) * 100}%` }} />
                </div>
                <div className="operator-row-foot">
                  <span>{formatPrice(row.avgPrice)}/kWh en moyenne</span>
                  <span>{row.available} disponible{row.available > 1 ? "s" : ""}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <header className="panel-head">
            <div>
              <p className="eyebrow">Infrastructure</p>
              <h2>Puissances installées</h2>
            </div>
          </header>

          <div className="power-chart">
            {powerRows.map((row) => (
              <div key={row.label} className="power-column">
                <span className="power-count">{row.count}</span>
                <span className="power-bar-track">
                  <span
                    className="power-bar"
                    style={{ height: `${Math.max(6, (row.count / maxPowerBucket) * 100)}%` }}
                  />
                </span>
                <span className="power-label">{row.label}</span>
              </div>
            ))}
          </div>

          <div className="connector-cards">
            {connectorRows.map((row) => (
              <div key={row.connector} className="connector-card">
                <span className="connector-icon">
                  <PlugZap size={15} />
                </span>
                <span>
                  <strong>{row.connector}</strong>
                  <small>{row.count} borne(s) équipée(s)</small>
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="stats-layout stats-layout-secondary">
        <section className="panel">
          <header className="panel-head">
            <div>
              <p className="eyebrow">Tarification</p>
              <h2>Grille des prix</h2>
            </div>
            <span className="panel-meta">
              <Coins size={13} /> DT / kWh
            </span>
          </header>

          <div className="price-summary">
            <div>
              <small>Minimum</small>
              <strong>{formatPrice(priceRows.min)}</strong>
            </div>
            <div className="price-highlight">
              <small>Moyenne réseau</small>
              <strong>{formatPrice(priceRows.avg)}</strong>
            </div>
            <div>
              <small>Maximum</small>
              <strong>{formatPrice(priceRows.max)}</strong>
            </div>
          </div>

          <div className="price-scale">
            <span className="price-scale-bar" />
            <div className="price-scale-labels">
              <span>{formatPrice(priceRows.min)}</span>
              <span>{formatPrice(priceRows.avg)}</span>
              <span>{formatPrice(priceRows.max)}</span>
            </div>
          </div>

          <p className="fine-print">
            Le prix affiché correspond au tarif par kilowattheure facturé par l&apos;opérateur.
            La recharge rapide DC reste plus chère que la charge lente AC.
          </p>
        </section>

        <section className="panel">
          <header className="panel-head">
            <div>
              <p className="eyebrow">Mon usage</p>
              <h2>Votre bilan personnel</h2>
            </div>
          </header>

          {historyStats.sessions ? (
            <div className="usage-grid">
              <div className="usage-item">
                <span className="usage-icon"><BatteryCharging size={17} /></span>
                <small>Sessions</small>
                <strong>{historyStats.sessions}</strong>
                <span className="usage-foot">recharges terminées</span>
              </div>
              <div className="usage-item">
                <span className="usage-icon"><Zap size={17} /></span>
                <small>Énergie</small>
                <strong>{formatNumber(historyStats.energy, 1)} kWh</strong>
                <span className="usage-foot">injectés dans la batterie</span>
              </div>
              <div className="usage-item">
                <span className="usage-icon"><Coins size={17} /></span>
                <small>Dépenses</small>
                <strong>{formatPrice(historyStats.spent)}</strong>
                <span className="usage-foot">{formatPrice(avgKwhPrice)}/kWh réel</span>
              </div>
              <div className="usage-item">
                <span className="usage-icon"><BarChart3 size={17} /></span>
                <small>Coût moyen</small>
                <strong>{formatPrice(avgSessionCost)}</strong>
                <span className="usage-foot">par session</span>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={<BatteryCharging size={22} />}
              title="Pas encore de recharge"
              description="Vos statistiques personnelles apparaîtront dès votre première session de recharge."
              action={
                <Link to="/bornes" className="btn btn-soft btn-sm">
                  Trouver une borne <ArrowUpRight size={14} />
                </Link>
              }
            />
          )}
        </section>
      </div>

      {history.length ? (
        <p className="results-note">
          Bilan calculé sur vos {history.length} dernière(s) recharge(s) enregistrée(s) localement.
        </p>
      ) : null}
    </div>
  );
}
