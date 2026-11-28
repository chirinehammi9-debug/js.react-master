export function hasCoords(station) {
  return (
    !!station &&
    Number.isFinite(Number(station.lat)) &&
    Number.isFinite(Number(station.lng))
  );
}

export function distanceKm(from, to) {
  if (!from || !hasCoords(to)) return NaN;
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(Number(to.lat) - from.lat);
  const dLng = toRad(Number(to.lng) - from.lng);
  const lat1 = toRad(from.lat);
  const lat2 = toRad(Number(to.lat));
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function nearestStation(stations, origin) {
  if (!origin) return null;
  let best = null;
  let bestDistance = Infinity;
  stations.forEach((station) => {
    const km = distanceKm(origin, station);
    if (Number.isFinite(km) && km < bestDistance) {
      bestDistance = km;
      best = station;
    }
  });
  return best ? { station: best, km: bestDistance } : null;
}

export function mapsUrl(station) {
  if (!hasCoords(station)) return "https://www.google.com/maps";
  const destination = `${station.lat},${station.lng}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

export function mapsSearchUrl(query) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
