import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  BatteryCharging,
  CheckCircle2,
  Clock,
  Coins,
  Download,
  History,
  Square,
  Timer,
  Trash2,
  Zap
} from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { chargingSnapshot } from "../lib/charging.js";
import { downloadCsv } from "../lib/export.js";
import {
  formatDateTime,
  formatDuration,
  formatNumber,
  formatPrice
} from "../lib/format.js";
import PageHeader from "../components/PageHeader.jsx";
import StatCard from "../components/StatCard.jsx";
import EmptyState from "../components/EmptyState.jsx";

export default function Sessions() {
  const {
    activeSession,
    history,
    historyStats,
    stopCharging,
    clearHistory,
    confirmAction,
    openStation,
    stations
  } = useApp();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!activeSession) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [activeSession]);

  const snapshot = activeSession ? chargingSnapshot(activeSession, now) : null;

  const avgSession = historyStats.sessions
    ? historyStats.spent / historyStats.sessions
    : 0;
  const avgEnergy = historyStats.sessions
    ? historyStats.energy / historyStats.sessions
    : 0;

  const sortedHistory = useMemo(
    () =>
      [...history].sort(
        (a, b) =>
          new Date(b.endedAt || b.startedAt).getTime() -
          new Date(a.endedAt || a.startedAt).getTime()
      ),
    [history]
  );

  const exportHistory = () => {
    downloadCsv(
      `ev-tunisia-recharges-${new Date().toISOString().slice(0, 10)}.csv`,
      sortedHistory,
      [
        { label: "Borne", value: (entry) => entry.stationName },
        { label: "Ville", value: (entry) => entry.city },
        { label: "Début", value: (entry) => formatDateTime(entry.startedAt) },
        { label: "Fin", value: (entry) => formatDateTime(entry.endedAt) },
        { label: "Durée (min)", value: (entry) => entry.durationMin },
        { label: "Énergie (kWh)", value: (entry) => entry.energyKwh },
        { label: "Coût (DT)", value: (entry) => entry.cost },
        { label: "Batterie départ (%)", value: (entry) => entry.startPercent },
        { label: "Batterie fin (%)", value: (entry) => entry.endPercent },
        { label: "Statut", value: (entry) => (entry.status === "stopped" ? "Arrêtée" : "Terminée") }
      ]
    );
  };

  const askClear = () => {
    confirmAction({
      title: "Effacer l'historique ?",
      message:
        "Toutes vos recharges enregistrées seront supprimées de ce navigateur. Les bornes et vos favoris ne sont pas concernés.",
      confirmLabel: "Effacer l'historique",
      tone: "danger",
      onConfirm: clearHistory
    });
  };

  const activeStation = activeSession
    ? stations.find((station) => station.id === activeSession.stationId)
    : null;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Journal de bord"
        title="Mes recharges"
        description="Suivez la session en cours et retrouvez l'ensemble de vos recharges, avec énergie et coût détaillés."
      >
        <button
          type="button"
          className="btn btn-ghost"
          onClick={exportHistory}
          disabled={!sortedHistory.length}
        >
          <Download size={16} /> Exporter CSV
        </button>
        {history.length ? (
          <button type="button" className="btn btn-danger-soft" onClick={askClear}>
            <Trash2 size={16} /> Effacer
          </button>
        ) : null}
      </PageHeader>

      {activeSession && snapshot ? (
        <section className="live-session">
          <div className="live-session-head">
            <span className="live-session-icon">
              <BatteryCharging size={20} />
            </span>
            <div className="live-session-title">
              <span className="live-pill">
                <span /> En cours
              </span>
              <h2>{activeSession.stationName}</h2>
              <p>
                {activeSession.city} · {activeSession.power} kW ·{" "}
                {formatPrice(activeSession.price)}/kWh
              </p>
            </div>
            <span className="live-session-percent">
              {Math.round(snapshot.currentPercent)}<small>%</small>
            </span>
          </div>

          <div className="live-session-progress">
            <span style={{ width: `${Math.min(100, Math.max(0, snapshot.currentPercent))}%` }} />
          </div>

          <div className="live-session-metrics">
            <div>
              <Zap size={16} />
              <small>Énergie délivrée</small>
              <strong>{snapshot.energyKwh.toFixed(1)} kWh</strong>
            </div>
            <div>
              <Coins size={16} />
              <small>Coût courant</small>
              <strong>{formatPrice(snapshot.cost)}</strong>
            </div>
            <div>
              <Timer size={16} />
              <small>Temps restant</small>
              <strong>{formatDuration(snapshot.minutesLeft)}</strong>
            </div>
            <div>
              <Clock size={16} />
              <small>Objectif</small>
              <strong>{activeSession.targetPercent}%</strong>
            </div>
          </div>

          <div className="live-session-actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => openStation(activeSession.stationId)}
            >
              <ArrowUpRight size={16} /> Fiche de la borne
            </button>
            <button type="button" className="btn btn-danger-soft" onClick={stopCharging}>
              <Square size={14} /> Arrêter la recharge
            </button>
          </div>

          {activeStation ? (
            <p className="live-session-note">
              Places libres sur cette borne : {activeStation.spots}/{activeStation.totalSpots}.
            </p>
          ) : null}
        </section>
      ) : (
        <section className="panel start-session-panel">
          <div className="start-session-copy">
            <span className="start-session-icon">
              <BatteryCharging size={22} />
            </span>
            <div>
              <h2>Aucune recharge en cours</h2>
              <p>
                Choisissez une borne disponible et lancez une session simulée : le suivi de
                batterie, d&apos;énergie et de coût s&apos;affiche en temps réel.
              </p>
            </div>
          </div>
          <Link to="/bornes" className="btn btn-primary">
            <Zap size={16} /> Trouver une borne
          </Link>
        </section>
      )}

      <div className="stats-grid">
        <StatCard
          icon={<History size={18} />}
          label="Sessions terminées"
          value={historyStats.sessions}
          hint="depuis le début de votre compte"
          tone="green"
        />
        <StatCard
          icon={<Zap size={18} />}
          label="Énergie totale"
          value={`${formatNumber(historyStats.energy, 1)} kWh`}
          hint={`${formatNumber(avgEnergy, 1)} kWh par session`}
          tone="lime"
        />
        <StatCard
          icon={<Coins size={18} />}
          label="Dépenses"
          value={formatPrice(historyStats.spent)}
          hint={`${formatPrice(avgSession)} en moyenne`}
          tone="amber"
        />
        <StatCard
          icon={<CheckCircle2 size={18} />}
          label="Durée cumulée"
          value={formatDuration(
            sortedHistory.reduce((sum, entry) => sum + Number(entry.durationMin || 0), 0)
          )}
          hint="temps passé branché"
          tone="blue"
        />
      </div>

      <section className="panel">
        <header className="panel-head">
          <div>
            <p className="eyebrow">Historique</p>
            <h2>Toutes mes recharges</h2>
          </div>
          <span className="panel-meta">
            {history.length} session{history.length > 1 ? "s" : ""}
          </span>
        </header>

        {sortedHistory.length ? (
          <div className="history-table-wrap">
            <table className="data-table sessions-table">
              <thead>
                <tr>
                  <th>Borne</th>
                  <th>Date</th>
                  <th>Durée</th>
                  <th>Énergie</th>
                  <th>Coût</th>
                  <th>Batterie</th>
                  <th>Statut</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {sortedHistory.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <span className="table-station">
                        <span className="table-station-icon">
                          <Zap size={14} />
                        </span>
                        <span>
                          <strong>{entry.stationName}</strong>
                          <small>{entry.city}</small>
                        </span>
                      </span>
                    </td>
                    <td>{formatDateTime(entry.endedAt || entry.startedAt)}</td>
                    <td>{formatDuration(entry.durationMin)}</td>
                    <td>{formatNumber(entry.energyKwh, 1)} kWh</td>
                    <td>{formatPrice(entry.cost)}</td>
                    <td className="battery-cell">
                      <span className="battery-bar">
                        <span style={{ width: `${Math.min(100, Number(entry.endPercent) || 0)}%` }} />
                      </span>
                      {entry.startPercent}% → {entry.endPercent}%
                    </td>
                    <td>
                      <span
                        className={`session-status ${
                          entry.status === "stopped" ? "is-stopped" : "is-complete"
                        }`}
                      >
                        {entry.status === "stopped" ? "Arrêtée" : "Terminée"}
                      </span>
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
            icon={<BatteryCharging size={24} />}
            title="Votre historique est vide"
            description="Chaque recharge lancée depuis une fiche borne est enregistrée ici, avec son coût et son énergie."
            action={
              <Link to="/bornes" className="btn btn-primary btn-sm">
                Démarrer une recharge <ArrowUpRight size={14} />
              </Link>
            }
          />
        )}
      </section>

      <p className="results-note">
        Les sessions sont simulées à des fins de démonstration : la durée et la consommation
        évoluent en temps réel à partir des caractéristiques de la borne.
      </p>
    </div>
  );
}
