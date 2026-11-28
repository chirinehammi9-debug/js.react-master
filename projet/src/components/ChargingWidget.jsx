import { useEffect, useState } from "react";
import {
  BatteryCharging,
  ChevronDown,
  Clock,
  Coins,
  ExternalLink,
  Square,
  Zap
} from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { chargingSnapshot } from "../lib/charging.js";
import { formatDuration, formatPrice } from "../lib/format.js";

export default function ChargingWidget() {
  const { activeSession, stopCharging, completeCharging, openStation } = useApp();
  const [now, setNow] = useState(() => Date.now());
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!activeSession) return undefined;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [activeSession]);

  useEffect(() => {
    if (activeSession) setCollapsed(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSession?.id]);

  const snapshot = activeSession ? chargingSnapshot(activeSession, now) : null;
  const isDone = Boolean(snapshot?.done);

  useEffect(() => {
    if (isDone) completeCharging();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDone]);

  if (!activeSession || !snapshot) return null;

  const percent = Math.round(snapshot.currentPercent);
  const elapsed = Math.max(
    0,
    Math.round((now - new Date(activeSession.startedAt).getTime()) / 60000)
  );

  return (
    <section
      className={`charging-widget ${collapsed ? "is-collapsed" : ""}`.trim()}
      aria-live="polite"
      aria-label="Recharge en cours"
    >
      <div className="charging-widget-head">
        <span className="charging-widget-pulse" aria-hidden="true">
          <Zap size={16} />
        </span>
        <div className="charging-widget-title">
          <span>Recharge en cours</span>
          <strong>{activeSession.stationName}</strong>
        </div>
        <span className="charging-widget-percent">{percent}%</span>
        <button
          type="button"
          className="icon-btn charging-collapse"
          onClick={() => setCollapsed((value) => !value)}
          aria-label={collapsed ? "Déplier le suivi de recharge" : "Replier le suivi de recharge"}
          aria-expanded={!collapsed}
        >
          <ChevronDown size={16} />
        </button>
      </div>

      {!collapsed ? (
        <div className="charging-widget-body">
          <div className="charging-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent}>
            <span style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
          </div>

          <div className="charging-widget-grid">
            <div>
              <BatteryCharging size={15} />
              <small>Énergie</small>
              <strong>{snapshot.energyKwh.toFixed(1)} kWh</strong>
            </div>
            <div>
              <Coins size={15} />
              <small>Coût</small>
              <strong>{formatPrice(snapshot.cost)}</strong>
            </div>
            <div>
              <Clock size={15} />
              <small>Restant</small>
              <strong>{formatDuration(snapshot.minutesLeft)}</strong>
            </div>
          </div>

          <p className="charging-widget-note">
            {percent} % de batterie · {formatDuration(elapsed)} écoulées
          </p>

          <div className="charging-widget-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => openStation(activeSession.stationId)}
            >
              <ExternalLink size={14} /> Voir la borne
            </button>
            <button type="button" className="btn btn-danger-soft btn-sm" onClick={stopCharging}>
              <Square size={13} /> Arrêter
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
