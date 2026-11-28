import { clamp } from "./format.js";

export const EFFICIENCY = 0.9;

export function estimateCharge({ batteryKwh, startPercent, targetPercent, power, price }) {
  const start = clamp(Number(startPercent) || 0, 0, 100);
  const target = clamp(Number(targetPercent) || 0, 0, 100);
  const delta = Math.max(0, target - start);
  const batteryEnergy = (Number(batteryKwh) || 0) * (delta / 100);
  const gridEnergy = batteryEnergy / EFFICIENCY;
  const minutes = power > 0 ? (gridEnergy / power) * 60 : 0;
  const cost = gridEnergy * (Number(price) || 0);

  return {
    start,
    target,
    delta,
    batteryEnergy,
    gridEnergy,
    minutes,
    cost
  };
}

export function buildActiveSession({ station, batteryKwh, startPercent, targetPercent }) {
  const estimate = estimateCharge({
    batteryKwh,
    startPercent,
    targetPercent,
    power: station.power,
    price: station.price
  });
  const startedAt = new Date().toISOString();
  const durationMs = Math.max(60_000, estimate.minutes * 60_000);

  return {
    id: `chg_${Date.now()}`,
    stationId: station.id,
    stationName: station.name,
    stationOperator: station.operator,
    city: station.city,
    power: station.power,
    price: station.price,
    batteryKwh: Number(batteryKwh),
    startPercent: estimate.start,
    targetPercent: estimate.target,
    targetEnergy: estimate.batteryEnergy,
    targetCost: estimate.cost,
    estimatedMinutes: estimate.minutes,
    startedAt,
    durationMs
  };
}

export function chargingSnapshot(session, now = Date.now()) {
  if (!session) return null;
  const started = new Date(session.startedAt).getTime();
  const elapsed = Math.max(0, now - started);
  const progress = clamp(elapsed / session.durationMs, 0, 1);
  const currentPercent =
    session.startPercent + (session.targetPercent - session.startPercent) * progress;
  const energyKwh = session.targetEnergy * progress;
  const cost = session.targetCost * progress;
  const minutesLeft = Math.max(0, (session.durationMs - elapsed) / 60_000);

  return {
    progress,
    currentPercent,
    energyKwh,
    cost,
    minutesLeft,
    done: progress >= 1
  };
}
