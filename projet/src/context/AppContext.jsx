import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { initialStations, initialUsers } from "../data/stations.js";
import { hashPassword, isValidEmail, verifyPassword } from "../lib/auth.js";
import {
  buildActiveSession,
  chargingSnapshot,
  estimateCharge
} from "../lib/charging.js";
import { nearestStation } from "../lib/geo.js";
import { clamp, firstName } from "../lib/format.js";
import {
  KEYS,
  clearAppStorage,
  loadActiveSession,
  loadFavorites,
  loadHistory,
  loadLocation,
  loadPreferences,
  loadSession,
  loadStations,
  loadUsers,
  writeValue
} from "../lib/storage.js";

const AppContext = createContext(null);

const AVATAR_COLORS = ["emerald", "sky", "violet", "rose", "amber", "teal"];

function pickAvatarColor(seed = "") {
  const total = [...seed].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return AVATAR_COLORS[total % AVATAR_COLORS.length];
}

export function AppProvider({ children }) {
  const [stations, setStations] = useState(loadStations);
  const [users, setUsers] = useState(loadUsers);
  const [session, setSession] = useState(loadSession);
  const [favorites, setFavorites] = useState(loadFavorites);
  const [history, setHistory] = useState(loadHistory);
  const [activeSession, setActiveSession] = useState(loadActiveSession);
  const [preferences, setPreferences] = useState(loadPreferences);
  const [userLocation, setUserLocation] = useState(loadLocation);
  const [locationError, setLocationError] = useState("");
  const [locating, setLocating] = useState(false);
  const [toast, setToast] = useState(null);
  const [detailStationId, setDetailStationId] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [stationForm, setStationForm] = useState(null);

  const toastTimer = useRef(null);
  const activeRef = useRef(activeSession);

  useEffect(() => {
    activeRef.current = activeSession;
  }, [activeSession]);

  // ---- Persistance locale ----
  useEffect(() => writeValue(KEYS.stations, stations), [stations]);
  useEffect(() => writeValue(KEYS.users, users), [users]);
  useEffect(() => writeValue(KEYS.favorites, favorites), [favorites]);
  useEffect(() => writeValue(KEYS.history, history), [history]);
  useEffect(() => writeValue(KEYS.activeSession, activeSession), [activeSession]);
  useEffect(() => writeValue(KEYS.preferences, preferences), [preferences]);

  useEffect(() => {
    if (session) writeValue(KEYS.session, session);
    else writeValue(KEYS.session, null);
  }, [session]);

  useEffect(() => {
    if (userLocation) writeValue(KEYS.location, userLocation);
  }, [userLocation]);

  useEffect(() => {
    document.documentElement.dataset.theme = preferences.theme;
    document.documentElement.style.colorScheme = preferences.theme;
  }, [preferences.theme]);

  useEffect(() => {
    document.documentElement.dataset.motion = preferences.reduceMotion ? "reduced" : "full";
  }, [preferences.reduceMotion]);

  // Migration douce des anciens mots de passe en clair.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const legacy = users.filter((user) => user.password && !user.passwordHash);
      if (!legacy.length) return;
      const migrated = await Promise.all(
        users.map(async (user) => {
          if (!user.password || user.passwordHash) return user;
          const passwordHash = await hashPassword(user.password);
          return { ...user, passwordHash, password: undefined };
        })
      );
      if (!cancelled) setUsers(migrated);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const notify = useCallback((message, tone = "success") => {
    setToast({ id: Date.now(), message, tone });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4200);
  }, []);

  const dismissToast = useCallback(() => {
    clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  const confirmAction = useCallback((options) => {
    setConfirmDialog(options);
  }, []);

  const closeConfirm = useCallback(() => setConfirmDialog(null), []);

  const runConfirm = useCallback(() => {
    const action = confirmDialog?.onConfirm;
    setConfirmDialog(null);
    if (typeof action === "function") action();
  }, [confirmDialog]);

  const currentUser = useMemo(() => {
    if (!session) return null;
    const found = users.find((user) => user.email === session.email);
    if (found) return found;
    return {
      ...session,
      avatarColor: session.avatarColor || pickAvatarColor(session.email || session.name)
    };
  }, [session, users]);

  const isAdmin = currentUser?.role === "admin";

  const login = useCallback(
    async ({ email, password }) => {
      const normalized = String(email || "").trim().toLowerCase();
      const user = users.find((item) => item.email.toLowerCase() === normalized);
      if (!user) {
        return { ok: false, error: "Aucun compte ne correspond à cette adresse email." };
      }
      const valid = await verifyPassword(user, password);
      if (!valid) {
        return { ok: false, error: "Mot de passe incorrect. Réessayez." };
      }

      if (user.password && !user.passwordHash) {
        const passwordHash = await hashPassword(password);
        setUsers((previous) =>
          previous.map((item) =>
            item.email === user.email
              ? { ...item, passwordHash, password: undefined }
              : item
          )
        );
      }

      setSession({ name: user.name, email: user.email, role: user.role });
      notify(`Bon retour, ${firstName(user.name)} !`, "success");
      return { ok: true };
    },
    [users, notify]
  );

  const register = useCallback(
    async ({ name, email, password }) => {
      const cleanName = String(name || "").trim();
      const normalized = String(email || "").trim().toLowerCase();

      if (cleanName.length < 2) {
        return { ok: false, error: "Indiquez votre nom complet (2 caractères minimum)." };
      }
      if (!isValidEmail(normalized)) {
        return { ok: false, error: "Cette adresse email n'est pas valide." };
      }
      if (String(password || "").length < 6) {
        return { ok: false, error: "Le mot de passe doit contenir au moins 6 caractères." };
      }
      if (users.some((user) => user.email.toLowerCase() === normalized)) {
        return { ok: false, error: "Un compte existe déjà avec cette adresse email." };
      }

      const passwordHash = await hashPassword(password);
      const user = {
        id: `usr_${Date.now()}`,
        name: cleanName,
        email: normalized,
        passwordHash,
        role: "conducteur",
        createdAt: new Date().toISOString(),
        avatarColor: pickAvatarColor(normalized)
      };

      setUsers((previous) => [...previous, user]);
      setSession({ name: user.name, email: user.email, role: user.role });
      notify("Votre compte a été créé. Bienvenue !", "success");
      return { ok: true };
    },
    [users, notify]
  );

  const logout = useCallback(() => {
    setSession(null);
    setDetailStationId(null);
  }, []);

  const updateProfile = useCallback(
    ({ name, email }) => {
      if (!currentUser) return { ok: false, error: "Session expirée." };
      const cleanName = String(name || "").trim();
      const normalized = String(email || "").trim().toLowerCase();

      if (cleanName.length < 2) {
        return { ok: false, error: "Le nom doit contenir au moins 2 caractères." };
      }
      if (!isValidEmail(normalized)) {
        return { ok: false, error: "Cette adresse email n'est pas valide." };
      }
      if (
        users.some(
          (user) => user.email.toLowerCase() === normalized && user.email !== currentUser.email
        )
      ) {
        return { ok: false, error: "Cette adresse email est déjà utilisée." };
      }

      setUsers((previous) =>
        previous.map((user) =>
          user.email === currentUser.email ? { ...user, name: cleanName, email: normalized } : user
        )
      );
      setSession((previous) =>
        previous ? { ...previous, name: cleanName, email: normalized } : previous
      );
      notify("Profil mis à jour.", "success");
      return { ok: true };
    },
    [currentUser, users, notify]
  );

  const changePassword = useCallback(
    async ({ currentPassword, newPassword }) => {
      if (!currentUser) return { ok: false, error: "Session expirée." };
      if (String(newPassword || "").length < 6) {
        return { ok: false, error: "Le nouveau mot de passe doit contenir au moins 6 caractères." };
      }
      const valid = await verifyPassword(currentUser, currentPassword);
      if (!valid) {
        return { ok: false, error: "Le mot de passe actuel est incorrect." };
      }
      const passwordHash = await hashPassword(newPassword);
      setUsers((previous) =>
        previous.map((user) =>
          user.email === currentUser.email
            ? { ...user, passwordHash, password: undefined }
            : user
        )
      );
      notify("Mot de passe modifié.", "success");
      return { ok: true };
    },
    [currentUser, notify]
  );

  const updatePreferences = useCallback((patch) => {
    setPreferences((previous) => ({ ...previous, ...patch }));
  }, []);

  const toggleTheme = useCallback(() => {
    setPreferences((previous) => ({
      ...previous,
      theme: previous.theme === "dark" ? "light" : "dark"
    }));
  }, []);

  const toggleFavorite = useCallback(
    (id) => {
      setFavorites((previous) => {
        const exists = previous.includes(id);
        notify(
          exists ? "Borne retirée des favoris." : "Borne ajoutée à vos favoris.",
          exists ? "info" : "success"
        );
        return exists ? previous.filter((item) => item !== id) : [...previous, id];
      });
    },
    [notify]
  );

  const addStation = useCallback(
    (payload) => {
      const nextId = stations.reduce((max, station) => Math.max(max, Number(station.id) || 0), 0) + 1;
      const station = {
        spots: 1,
        totalSpots: 1,
        hours: "24/7",
        rating: 4.5,
        reviews: 0,
        amenities: [],
        connectors: [payload.connector || "Type 2"],
        ...payload,
        id: nextId
      };
      setStations((previous) => [station, ...previous]);
      notify("Nouvelle borne ajoutée au réseau.", "success");
      return station;
    },
    [stations, notify]
  );

  const updateStation = useCallback(
    (id, payload) => {
      setStations((previous) =>
        previous.map((station) =>
          station.id === id ? { ...station, ...payload, id } : station
        )
      );
      notify("Borne mise à jour.", "success");
    },
    [notify]
  );

  const deleteStation = useCallback(
    (id) => {
      setStations((previous) => previous.filter((station) => station.id !== id));
      setFavorites((previous) => previous.filter((item) => item !== id));
      setDetailStationId((previous) => (previous === id ? null : previous));
      notify("Borne supprimée du réseau.", "info");
    },
    [notify]
  );

  const addUser = useCallback(
    async ({ name, email, password, role }) => {
      const cleanName = String(name || "").trim();
      const normalized = String(email || "").trim().toLowerCase();
      if (cleanName.length < 2) return { ok: false, error: "Nom trop court." };
      if (!isValidEmail(normalized)) return { ok: false, error: "Email invalide." };
      if (String(password || "").length < 6) {
        return { ok: false, error: "Le mot de passe doit contenir au moins 6 caractères." };
      }
      if (users.some((user) => user.email.toLowerCase() === normalized)) {
        return { ok: false, error: "Un compte existe déjà avec cet email." };
      }
      const passwordHash = await hashPassword(password);
      const user = {
        id: `usr_${Date.now()}`,
        name: cleanName,
        email: normalized,
        passwordHash,
        role: role === "admin" ? "admin" : "conducteur",
        createdAt: new Date().toISOString(),
        avatarColor: pickAvatarColor(normalized)
      };
      setUsers((previous) => [...previous, user]);
      notify("Compte utilisateur créé.", "success");
      return { ok: true };
    },
    [users, notify]
  );

  const updateUserRole = useCallback(
    (email, role) => {
      if (email === currentUser?.email) {
        notify("Vous ne pouvez pas modifier votre propre rôle.", "error");
        return;
      }
      setUsers((previous) =>
        previous.map((user) =>
          user.email === email
            ? { ...user, role: role === "admin" ? "admin" : "conducteur" }
            : user
        )
      );
      notify("Rôle mis à jour.", "success");
    },
    [currentUser, notify]
  );

  const deleteUser = useCallback(
    (email) => {
      if (email === currentUser?.email) {
        notify("Vous ne pouvez pas supprimer votre propre compte.", "error");
        return;
      }
      setUsers((previous) => previous.filter((user) => user.email !== email));
      notify("Compte supprimé.", "info");
    },
    [currentUser, notify]
  );

  const openStation = useCallback((id) => setDetailStationId(id), []);
  const closeStation = useCallback(() => setDetailStationId(null), []);

  const openStationForm = useCallback((station = null) => {
    setDetailStationId(null);
    setStationForm({ mode: station ? "edit" : "create", station });
  }, []);

  const closeStationForm = useCallback(() => setStationForm(null), []);

  const startCharging = useCallback(
    ({ station, batteryKwh, startPercent, targetPercent }) => {
      if (activeRef.current) {
        notify("Une recharge est déjà en cours.", "error");
        return { ok: false };
      }
      if (!station || station.status !== "Disponible") {
        notify("Cette borne n'est pas disponible pour le moment.", "error");
        return { ok: false };
      }
      const capacity = Number(batteryKwh);
      if (!Number.isFinite(capacity) || capacity < 10 || capacity > 150) {
        notify("Capacité de batterie invalide (10 à 150 kWh).", "error");
        return { ok: false };
      }
      const start = clamp(Number(startPercent) || 0, 0, 100);
      const target = clamp(Number(targetPercent) || 0, 0, 100);
      if (target <= start) {
        notify("Le niveau cible doit être supérieur au niveau actuel.", "error");
        return { ok: false };
      }

      const sessionData = buildActiveSession({
        station,
        batteryKwh: capacity,
        startPercent: start,
        targetPercent: target
      });

      activeRef.current = sessionData;
      setActiveSession(sessionData);
      setStations((previous) =>
        previous.map((item) => {
          if (item.id !== station.id) return item;
          const spots = Math.max(0, Number(item.spots) - 1);
          return {
            ...item,
            spots,
            status: spots === 0 ? "Occupée" : item.status
          };
        })
      );
      setDetailStationId(null);
      notify(`Recharge démarrée à ${station.name}.`, "success");
      return { ok: true, session: sessionData };
    },
    [notify]
  );

  const finishCharging = useCallback(
    (reason = "completed") => {
      const sessionData = activeRef.current;
      if (!sessionData) return;
      activeRef.current = null;

      const snapshot = chargingSnapshot(sessionData);
      const endedAt = new Date().toISOString();
      const record = {
        id: sessionData.id,
        stationId: sessionData.stationId,
        stationName: sessionData.stationName,
        city: sessionData.city,
        startedAt: sessionData.startedAt,
        endedAt,
        energyKwh: Number(snapshot.energyKwh.toFixed(2)),
        cost: Number(snapshot.cost.toFixed(2)),
        startPercent: sessionData.startPercent,
        endPercent: Number(snapshot.currentPercent.toFixed(0)),
        durationMin: Math.max(
          1,
          Math.round(
            (new Date(endedAt).getTime() - new Date(sessionData.startedAt).getTime()) / 60000
          )
        ),
        status: reason === "stopped" ? "stopped" : "completed"
      };

      setHistory((previous) => [record, ...previous].slice(0, 50));
      setActiveSession(null);
      setStations((previous) =>
        previous.map((station) => {
          if (station.id !== sessionData.stationId) return station;
          return {
            ...station,
            spots: Math.min(Number(station.totalSpots) || 1, Number(station.spots) + 1),
            status: station.status === "Occupée" ? "Disponible" : station.status
          };
        })
      );

      notify(
        reason === "stopped"
          ? `Recharge arrêtée : ${record.energyKwh} kWh pour ${record.cost.toFixed(2)} DT.`
          : `Recharge terminée : ${record.energyKwh} kWh pour ${record.cost.toFixed(2)} DT.`,
        reason === "stopped" ? "info" : "success"
      );
    },
    [notify]
  );

  const stopCharging = useCallback(() => finishCharging("stopped"), [finishCharging]);
  const completeCharging = useCallback(() => finishCharging("completed"), [finishCharging]);

  const clearHistory = useCallback(() => {
    setHistory([]);
    notify("Historique des recharges effacé.", "info");
  }, [notify]);

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError("La géolocalisation n'est pas disponible dans ce navigateur.");
      return;
    }
    setLocating(true);
    setLocationError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
        setLocating(false);
        notify("Position mise à jour.", "success");
      },
      (error) => {
        const messages = {
          1: "Autorisez la localisation dans les réglages du navigateur.",
          2: "Votre position est indisponible pour le moment.",
          3: "La demande de localisation a expiré."
        };
        setLocationError(messages[error.code] || "Impossible de récupérer votre position.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [notify]);

  const clearLocation = useCallback(() => {
    setUserLocation(null);
    setLocationError("");
    writeValue(KEYS.location, null);
  }, []);

  const resetData = useCallback(() => {
    clearAppStorage();
    setStations(initialStations.map((station) => ({ ...station })));
    setUsers(initialUsers.map((user) => ({ ...user })));
    setFavorites([]);
    setHistory([]);
    setActiveSession(null);
    activeRef.current = null;
    setPreferences({ theme: "light", notifications: true, reduceMotion: false });
    setUserLocation(null);
    setLocationError("");
    setSession(null);
    setDetailStationId(null);
    setToast(null);
  }, []);

  const favoriteStations = useMemo(
    () => stations.filter((station) => favorites.includes(station.id)),
    [stations, favorites]
  );

  const nearest = useMemo(
    () => nearestStation(stations, userLocation),
    [stations, userLocation]
  );

  const stats = useMemo(() => {
    const available = stations.filter((station) => station.status === "Disponible").length;
    const occupied = stations.filter((station) => station.status === "Occupée").length;
    const outOfService = stations.filter((station) => station.status === "Hors service").length;
    const totalPower = stations.reduce((sum, station) => sum + Number(station.power || 0), 0);
    const avgPrice = stations.length
      ? stations.reduce((sum, station) => sum + Number(station.price || 0), 0) / stations.length
      : 0;
    return {
      total: stations.length,
      available,
      occupied,
      outOfService,
      totalPower,
      avgPrice,
      availabilityRate: stations.length
        ? Math.round((available / stations.length) * 100)
        : 0,
      cities: new Set(stations.map((station) => station.city).filter(Boolean)).size
    };
  }, [stations]);

  const historyStats = useMemo(
    () =>
      history.reduce(
        (accumulator, entry) => ({
          sessions: accumulator.sessions + 1,
          energy: accumulator.energy + Number(entry.energyKwh || 0),
          spent: accumulator.spent + Number(entry.cost || 0)
        }),
        { sessions: 0, energy: 0, spent: 0 }
      ),
    [history]
  );

  const detailStation = useMemo(
    () => stations.find((station) => station.id === detailStationId) || null,
    [stations, detailStationId]
  );

  const value = useMemo(
    () => ({
      stations,
      users,
      session,
      currentUser,
      isAdmin,
      favorites,
      favoriteStations,
      history,
      historyStats,
      activeSession,
      preferences,
      userLocation,
      locationError,
      locating,
      toast,
      detailStation,
      confirmDialog,
      stationForm,
      stats,
      nearest,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
      updatePreferences,
      toggleTheme,
      toggleFavorite,
      addStation,
      updateStation,
      deleteStation,
      addUser,
      updateUserRole,
      deleteUser,
      openStation,
      closeStation,
      openStationForm,
      closeStationForm,
      startCharging,
      stopCharging,
      completeCharging,
      clearHistory,
      locate,
      clearLocation,
      notify,
      dismissToast,
      confirmAction,
      closeConfirm,
      runConfirm,
      resetData,
      estimateCharge
    }),
    [
      stations,
      users,
      session,
      currentUser,
      isAdmin,
      favorites,
      favoriteStations,
      history,
      historyStats,
      activeSession,
      preferences,
      userLocation,
      locationError,
      locating,
      toast,
      detailStation,
      confirmDialog,
      stationForm,
      stats,
      nearest,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
      updatePreferences,
      toggleTheme,
      toggleFavorite,
      addStation,
      updateStation,
      deleteStation,
      addUser,
      updateUserRole,
      deleteUser,
      openStation,
      closeStation,
      openStationForm,
      closeStationForm,
      startCharging,
      stopCharging,
      completeCharging,
      clearHistory,
      locate,
      clearLocation,
      notify,
      dismissToast,
      confirmAction,
      closeConfirm,
      runConfirm,
      resetData
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp doit être utilisé dans AppProvider.");
  return context;
}
