import { initialStations, initialUsers } from "../data/stations.js";

const PREFIX = "evt";
const VERSION = "v2";

export const KEYS = {
  stations: `${PREFIX}:stations:${VERSION}`,
  users: `${PREFIX}:users:${VERSION}`,
  session: `${PREFIX}:session:${VERSION}`,
  favorites: `${PREFIX}:favorites:${VERSION}`,
  history: `${PREFIX}:history:${VERSION}`,
  activeSession: `${PREFIX}:active-session:${VERSION}`,
  preferences: `${PREFIX}:preferences:${VERSION}`,
  location: `${PREFIX}:location:${VERSION}`
};

const LEGACY_KEYS = {
  stations: "evt-stations",
  users: "evt-users",
  session: "evt-session",
  favorites: "evt-favorites"
};

function safeParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function readValue(key, fallback = null) {
  try {
    return safeParse(localStorage.getItem(key), fallback);
  } catch {
    return fallback;
  }
}

export function writeValue(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* stockage indisponible : l'application reste utilisable en mémoire */
  }
}

export function removeValue(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

function readMigrated(key, legacyKey) {
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) return safeParse(raw, null);
  } catch {
    /* ignore */
  }
  return readValue(legacyKey, null);
}

function normalizeStation(station, fallback = {}) {
  const base = { ...fallback, ...station };
  const connectors = Array.isArray(base.connectors) && base.connectors.length
    ? base.connectors
    : base.connector
      ? [base.connector]
      : ["Type 2"];
  const totalSpots = Number(base.totalSpots);
  const spots = Number(base.spots);

  return {
    ...base,
    id: base.id,
    name: String(base.name || "Borne sans nom"),
    operator: String(base.operator || "Réseau EV Tunisia"),
    city: String(base.city || "Tunisie"),
    address: String(base.address || ""),
    lat: Number(base.lat),
    lng: Number(base.lng),
    power: Number(base.power) || 22,
    price: Number(base.price) || 0,
    connector: base.connector || connectors[0],
    connectors,
    status: ["Disponible", "Occupée", "Hors service"].includes(base.status)
      ? base.status
      : "Disponible",
    spots: Number.isFinite(spots) ? spots : 0,
    totalSpots: Number.isFinite(totalSpots) && totalSpots > 0 ? totalSpots : 1,
    hours: base.hours || "24/7",
    rating: Number(base.rating) || 4.5,
    reviews: Number(base.reviews) || 0,
    amenities: Array.isArray(base.amenities) ? base.amenities : [],
    featured: Boolean(base.featured)
  };
}

export function loadStations() {
  const stored = readMigrated(KEYS.stations, LEGACY_KEYS.stations);
  const list = Array.isArray(stored) ? stored : [];
  const byId = new Map(list.map((station) => [station.id, station]));
  const defaultIds = new Set(initialStations.map((station) => station.id));

  const merged = initialStations.map((definition) =>
    normalizeStation(byId.get(definition.id) || {}, definition)
  );

  const custom = list
    .filter((station) => !defaultIds.has(station.id))
    .map((station) => normalizeStation(station));

  return [...merged, ...custom];
}

export function loadUsers() {
  const stored = readMigrated(KEYS.users, LEGACY_KEYS.users);
  const list = Array.isArray(stored) ? stored : [];
  const byEmail = new Map(
    list
      .filter((user) => user && user.email)
      .map((user) => [String(user.email).toLowerCase(), user])
  );

  const defaults = initialUsers.map((definition) => {
    const existing = byEmail.get(definition.email.toLowerCase());
    if (!existing) return { ...definition };
    return {
      ...definition,
      ...existing,
      email: definition.email,
      passwordHash: existing.passwordHash || definition.passwordHash,
      createdAt: existing.createdAt || definition.createdAt
    };
  });

  const defaultEmails = new Set(initialUsers.map((user) => user.email.toLowerCase()));
  const custom = list
    .filter((user) => user?.email && !defaultEmails.has(String(user.email).toLowerCase()))
    .map((user) => ({
      id: user.id || `usr_${Date.now()}`,
      name: user.name || "Utilisateur",
      email: String(user.email).toLowerCase(),
      role: user.role === "admin" ? "admin" : "conducteur",
      passwordHash: user.passwordHash || null,
      password: user.password || null,
      createdAt: user.createdAt || new Date().toISOString(),
      avatarColor: user.avatarColor || "emerald"
    }));

  return [...defaults, ...custom];
}

export function loadSession() {
  const stored = readMigrated(KEYS.session, LEGACY_KEYS.session);
  if (!stored || !stored.email) return null;
  return {
    name: stored.name || "Conducteur",
    email: String(stored.email).toLowerCase(),
    role: stored.role === "admin" ? "admin" : "conducteur"
  };
}

export function loadFavorites() {
  const stored = readMigrated(KEYS.favorites, LEGACY_KEYS.favorites);
  if (!Array.isArray(stored)) return [];
  return [...new Set(stored)];
}

export function loadHistory() {
  const stored = readValue(KEYS.history, []);
  return Array.isArray(stored) ? stored : [];
}

export function loadActiveSession() {
  const stored = readValue(KEYS.activeSession, null);
  return stored && stored.stationId ? stored : null;
}

export function loadPreferences() {
  const stored = readValue(KEYS.preferences, {});
  return {
    theme: stored?.theme === "dark" ? "dark" : "light",
    notifications: stored?.notifications !== false,
    reduceMotion: Boolean(stored?.reduceMotion)
  };
}

export function loadLocation() {
  const stored = readValue(KEYS.location, null);
  if (!stored) return null;
  const lat = Number(stored.lat);
  const lng = Number(stored.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

export function clearAppStorage() {
  try {
    Object.values(KEYS).forEach((key) => localStorage.removeItem(key));
    Object.values(LEGACY_KEYS).forEach((key) => localStorage.removeItem(key));
  } catch {
    /* ignore */
  }
}
