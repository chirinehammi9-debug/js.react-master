import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  CONNECTORS,
  PAGE_LABELS,
  STATUSES,
  demoUsers,
  initialStations
} from "./data.js";
import {
  distanceKm,
  escapeHtml,
  formatDistance,
  formatNumber,
  hasCoords,
  readStorage
} from "./utils.js";

const DEFAULT_LAT = 36.8065;
const DEFAULT_LNG = 10.1815;

function App() {
  const [stations, setStations] = useState(() => {
    const stored = readStorage("evt-stations", initialStations);
    const list = Array.isArray(stored) ? stored : initialStations;
    return list.map((station) => {
      const original = initialStations.find((item) => item.id === station.id);
      return original ? { ...station, lat: original.lat, lng: original.lng } : station;
    });
  });

  const [users, setUsers] = useState(() => {
    const stored = readStorage("evt-users", demoUsers);
    return Array.isArray(stored) && stored.length ? stored : demoUsers;
  });

  const [session, setSession] = useState(() => readStorage("evt-session", null));

  const [favorites, setFavorites] = useState(() => {
    const stored = readStorage("evt-favorites", []);
    return Array.isArray(stored) ? stored : [];
  });

  const [page, setPage] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("Toutes les villes");
  const [status, setStatus] = useState("Tous les états");
  const [modal, setModal] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [authMode, setAuthMode] = useState("login");
  const [userLocation, setUserLocation] = useState(null);
  const [locationError, setLocationError] = useState("");
  const [focusTarget, setFocusTarget] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(new Map());
  const userMarkerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const focusCounterRef = useRef(0);

  // ---- Persistance ----
  useEffect(() => {
    localStorage.setItem("evt-stations", JSON.stringify(stations));
  }, [stations]);

  useEffect(() => {
    localStorage.setItem("evt-users", JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (session) {
      localStorage.setItem("evt-session", JSON.stringify(session));
    } else {
      localStorage.removeItem("evt-session");
    }
  }, [session]);

  useEffect(() => {
    localStorage.setItem("evt-favorites", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => () => clearTimeout(toastTimerRef.current), []);

  const isAdmin = session?.role === "admin";

  const cities = useMemo(
    () => [
      "Toutes les villes",
      ...new Set(stations.map((station) => station.city).filter(Boolean))
    ],
    [stations]
  );

  const filteredStations = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return stations.filter((station) => {
      const text = `${station.name || ""} ${station.city || ""} ${station.address || ""}`.toLowerCase();
      const matchesSearch = !needle || text.includes(needle);
      const matchesCity = city === "Toutes les villes" || station.city === city;
      const matchesStatus = status === "Tous les états" || station.status === status;
      return matchesSearch && matchesCity && matchesStatus;
    });
  }, [stations, search, city, status]);

  const favoriteStations = useMemo(
    () => stations.filter((station) => favorites.includes(station.id)),
    [stations, favorites]
  );

  const available = stations.filter((s) => s.status === "Disponible").length;
  const occupied = stations.filter((s) => s.status === "Occupée").length;
  const outOfService = stations.filter((s) => s.status === "Hors service").length;

  const totalPower = stations.reduce((sum, s) => sum + (Number(s.power) || 0), 0);
  const avgPrice = stations.length
    ? stations.reduce((sum, s) => sum + (Number(s.price) || 0), 0) / stations.length
    : 0;
  const availabilityRate = stations.length
    ? Math.round((available / stations.length) * 100)
    : 0;

  const cityCounts = useMemo(() => {
    const counts = cities.slice(1).map((name) => ({
      name,
      count: stations.filter((s) => s.city === name).length
    }));
    return counts.sort((a, b) => b.count - a.count);
  }, [cities, stations]);

  const connectorCounts = CONNECTORS.map((name) => ({
    name,
    count: stations.filter((s) => s.connector === name).length
  }));

  // Borne la plus proche de l'utilisateur
  const nearest = useMemo(() => {
    if (!userLocation) return null;
    let best = null;
    let bestDistance = Infinity;
    stations.forEach((station) => {
      if (!hasCoords(station)) return;
      const km = distanceKm(userLocation, station);
      if (km < bestDistance) {
        bestDistance = km;
        best = station;
      }
    });
    return best ? { station: best, km: bestDistance } : null;
  }, [userLocation, stations]);

  // ---- Carte Leaflet ----
  useEffect(() => {
    if (page !== "map" || !mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current).setView([34.0, 9.5], 7);

    const streetLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19
    });

    const satelliteLayer = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      { attribution: "Tiles © Esri", maxZoom: 19 }
    );

    streetLayer.addTo(map);

    L.control
      .layers(
        { Plan: streetLayer, Satellite: satelliteLayer },
        null,
        { position: "topright" }
      )
      .addTo(map);

    L.control.scale().addTo(map);
    mapRef.current = map;

    return () => {
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current.clear();
      if (userMarkerRef.current) {
        userMarkerRef.current.remove();
        userMarkerRef.current = null;
      }
      map.remove();
      mapRef.current = null;
    };
  }, [page]);

  // Marqueurs des bornes (selon les filtres actifs)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    filteredStations.forEach((station) => {
      if (!hasCoords(station)) return;

      const color =
        station.status === "Disponible"
          ? "#15803d"
          : station.status === "Occupée"
          ? "#c2410c"
          : "#b91c1c";

      const icon = L.divIcon({
        className: "charging-marker",
        html: `<span style="background:${color}">⚡</span>`,
        iconSize: [36, 36],
        iconAnchor: [18, 36]
      });

      const popup =
        `<b>${escapeHtml(station.name)}</b><br>` +
        `${escapeHtml(station.address)}<br>` +
        `${formatNumber(station.power)} kW · ${escapeHtml(station.status)}<br>` +
        `${formatNumber(station.price, 2)} DT/kWh`;

      const marker = L.marker([station.lat, station.lng], { icon })
        .addTo(map)
        .bindPopup(popup);

      markersRef.current.set(station.id, marker);
    });
  }, [filteredStations, page]);

  // Marqueur de la position utilisateur
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (!userLocation) return;

    const icon = L.divIcon({
      className: "user-marker",
      html: "<span></span>",
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    });

    userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], {
      icon,
      zIndexOffset: 1000
    })
      .addTo(map)
      .bindPopup("<b>Votre position</b>");
  }, [userLocation, page]);

  useEffect(() => {
    if (!mapRef.current || !userLocation) return;
    mapRef.current.setView([userLocation.lat, userLocation.lng], 13);
  }, [userLocation, page]);

  // Zoom + popup sur une borne demandée
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusTarget) return;

    const station = stations.find((item) => item.id === focusTarget.id);
    if (!station || !hasCoords(station)) return;

    map.setView([station.lat, station.lng], 15, { animate: true });
    markersRef.current.get(station.id)?.openPopup();
  }, [focusTarget, stations, filteredStations, page]);

  function notify(text) {
    setMessage(text);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setMessage(""), 3500);
  }

  function goTo(nextPage) {
    setPage(nextPage);
    setSidebarOpen(false);
  }

  function focusStation(id) {
    focusCounterRef.current += 1;
    setFocusTarget({ id, n: focusCounterRef.current });
    setPage("map");
    setSidebarOpen(false);
  }

  function toggleFavorite(id) {
    setFavorites((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  // ---- Authentification ----
  function handleLogin(event) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).toLowerCase().trim();
    const password = String(form.get("password"));

    const user = users.find(
      (item) => item.email.toLowerCase() === email && item.password === password
    );

    if (!user) {
      setError("Email ou mot de passe incorrect.");
      return;
    }

    setSession({ name: user.name, email: user.email, role: user.role });
    setPage("dashboard");
    setError("");
  }

  function handleRegister(event) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    const email = String(form.get("email")).toLowerCase().trim();
    const password = String(form.get("password"));

    if (name.length < 2) {
      setError("Veuillez indiquer votre nom complet.");
      return;
    }

    if (password.length < 4) {
      setError("Le mot de passe doit contenir au moins 4 caractères.");
      return;
    }

    if (users.some((user) => user.email.toLowerCase() === email)) {
      setError("Cette adresse email existe déjà.");
      return;
    }

    setUsers((previous) => [...previous, { name, email, password, role: "conducteur" }]);
    setSession({ name, email, role: "conducteur" });
    setPage("dashboard");
    setError("");
  }

  // ---- Gestion des bornes ----
  function saveStation(event) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const lat = Number(form.get("lat"));
    const lng = Number(form.get("lng"));
    const power = Number(form.get("power"));
    const price = Number(form.get("price"));

    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      notify("Latitude invalide (attendu entre -90 et 90).");
      return;
    }

    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      notify("Longitude invalide (attendu entre -180 et 180).");
      return;
    }

    if (!Number.isFinite(power) || power <= 0) {
      notify("La puissance doit être supérieure à 0.");
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      notify("Le prix ne peut pas être négatif.");
      return;
    }

    const station = {
      id: modal?.station?.id ?? Date.now(),
      name: String(form.get("name")).trim(),
      city: String(form.get("city")).trim(),
      address: String(form.get("address")).trim(),
      power,
      price,
      connector: String(form.get("connector")),
      status: String(form.get("status")),
      lat,
      lng
    };

    if (modal?.station) {
      setStations((previous) =>
        previous.map((item) => (item.id === station.id ? station : item))
      );
      notify("Borne modifiée avec succès.");
    } else {
      setStations((previous) => [station, ...previous]);
      notify("Borne ajoutée avec succès.");
    }

    setModal(null);
  }

  function deleteStation(station) {
    if (!window.confirm(`Supprimer la borne ${station.name} ?`)) return;
    setStations((previous) => previous.filter((item) => item.id !== station.id));
    setFavorites((previous) => previous.filter((id) => id !== station.id));
    notify("Borne supprimée.");
  }

  function deleteUser(user) {
    if (user.email === session?.email) {
      notify("Vous ne pouvez pas supprimer votre propre compte.");
      return;
    }
    if (!window.confirm(`Supprimer le compte ${user.name} ?`)) return;
    setUsers((previous) => previous.filter((item) => item.email !== user.email));
    notify("Utilisateur supprimé.");
  }

  function locateUser() {
    if (!navigator.geolocation) {
      setLocationError("La géolocalisation n'est pas prise en charge par ce navigateur.");
      return;
    }

    setLocationError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
        notify("Votre position a été localisée.");
      },
      (error) => {
        const messages = {
          1: "Autorisez l'accès à la localisation dans votre navigateur.",
          2: "Votre position est actuellement indisponible.",
          3: "La demande de localisation a expiré."
        };
        setLocationError(messages[error.code] || "Impossible de déterminer votre position.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }

  // ---- Écran de connexion ----
  if (!session) {
    return (
      <div className="auth-page">
        <form
          className="auth-card"
          onSubmit={authMode === "login" ? handleLogin : handleRegister}
        >
          <div className="brand">⚡ EV TUNISIA</div>

          <h1>
            {authMode === "login" ? "Bienvenue sur EV Tunisia" : "Créer un compte"}
          </h1>

          <p className="muted">Localisation et gestion des bornes de recharge.</p>

          <div className="auth-tabs">
            <button
              type="button"
              className={authMode === "login" ? "selected" : ""}
              onClick={() => {
                setAuthMode("login");
                setError("");
              }}
            >
              Connexion
            </button>
            <button
              type="button"
              className={authMode === "register" ? "selected" : ""}
              onClick={() => {
                setAuthMode("register");
                setError("");
              }}
            >
              Inscription
            </button>
          </div>

          {authMode === "register" && (
            <label>
              Nom complet
              <input name="name" required placeholder="Votre nom" />
            </label>
          )}

          <label>
            Adresse email
            <input
              name="email"
              type="email"
              required
              autoComplete="username"
              placeholder="nom@exemple.com"
            />
          </label>

          <label>
            Mot de passe
            <input
              name="password"
              type="password"
              required
              autoComplete={authMode === "login" ? "current-password" : "new-password"}
              minLength={authMode === "register" ? 4 : undefined}
              placeholder="Votre mot de passe"
            />
          </label>

          {error && <p className="error">{error}</p>}

          <button className="primary-btn" type="submit">
            {authMode === "login" ? "Se connecter" : "Créer mon compte"}
          </button>

          {authMode === "login" && (
            <div className="demo">
              <b>Comptes de démonstration</b>
              <p>Conducteur : conducteur@evtunisia.tn / 1234</p>
              <p>Admin : admin@evtunisia.tn / admin123</p>
            </div>
          )}
        </form>
      </div>
    );
  }

  const percent = (value) =>
    stations.length ? (value / stations.length) * 100 : 0;

  const maxCityCount = Math.max(1, ...cityCounts.map((item) => item.count));
  const maxConnectorCount = Math.max(1, ...connectorCounts.map((item) => item.count));

  return (
    <div className="app">
      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="brand">⚡ EV TUNISIA</div>

        <p className="side-label">
          ESPACE {isAdmin ? "ADMINISTRATEUR" : "CONDUCTEUR"}
        </p>

        <nav>
          <NavButton active={page === "dashboard"} onClick={() => goTo("dashboard")}>
            Tableau de bord
          </NavButton>

          <NavButton active={page === "stations"} onClick={() => goTo("stations")}>
            Bornes de recharge
          </NavButton>

          <NavButton active={page === "map"} onClick={() => goTo("map")}>
            Carte des bornes
          </NavButton>

          <NavButton active={page === "favorites"} onClick={() => goTo("favorites")}>
            Favoris
            {favorites.length > 0 && (
              <span className="nav-count">{favorites.length}</span>
            )}
          </NavButton>

          <NavButton active={page === "statistics"} onClick={() => goTo("statistics")}>
            Statistiques
          </NavButton>

          {isAdmin && (
            <NavButton active={page === "users"} onClick={() => goTo("users")}>
              Utilisateurs
            </NavButton>
          )}
        </nav>

        <div className="profile">
          <b>{session.name}</b>
          <small>{isAdmin ? "Administrateur" : "Conducteur"}</small>
          <button
            className="logout"
            onClick={() => {
              setSession(null);
              setPage("dashboard");
            }}
          >
            Déconnexion
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-toggle"
              onClick={() => setSidebarOpen((open) => !open)}
              aria-label="Ouvrir ou fermer le menu"
              aria-expanded={sidebarOpen}
            >
              ☰
            </button>
            <span>EV Tunisia / {PAGE_LABELS[page] || page}</span>
          </div>
          <span className="service">● Service opérationnel</span>
        </header>

        <div className="content">
          {message && (
            <div className="toast" role="status">
              <span>{message}</span>
              <button
                type="button"
                className="toast-close"
                onClick={() => setMessage("")}
                aria-label="Fermer la notification"
              >
                ✕
              </button>
            </div>
          )}

          {page === "dashboard" && (
            <>
              <div className="page-heading">
                <div>
                  <h1>Tableau de bord</h1>
                  <p>Vue d'ensemble du réseau de recharge.</p>
                </div>

                <button className="primary-btn" onClick={() => goTo("map")}>
                  Voir la carte
                </button>
              </div>

              <div className="hero">
                <span>EV TUNISIA</span>
                <h2>La recharge, simplifiée.</h2>
                <p>
                  Trouvez une borne, vérifiez sa disponibilité et reprenez la route.
                </p>

                <button className="light-btn" onClick={() => goTo("stations")}>
                  Explorer les bornes →
                </button>
              </div>

              <div className="stats">
                <Stat title="Total des bornes" value={stations.length} />
                <Stat title="Disponibles" value={available} />
                <Stat title="Occupées" value={occupied} />
                <Stat title="Hors service" value={outOfService} />
              </div>

              <h2 className="section-title">Bornes du réseau</h2>

              <div className="station-grid">
                {stations.slice(0, 3).map((station) => (
                  <StationCard
                    key={station.id}
                    station={station}
                    isFavorite={favorites.includes(station.id)}
                    onToggleFavorite={() => toggleFavorite(station.id)}
                    onLocate={() => focusStation(station.id)}
                  />
                ))}
              </div>
            </>
          )}

          {page === "stations" && (
            <>
              <div className="page-heading">
                <div>
                  <h1>Bornes de recharge</h1>
                  <p>Rechercher et gérer les bornes du réseau.</p>
                </div>

                {isAdmin && (
                  <button className="primary-btn" onClick={() => setModal({ station: null })}>
                    + Ajouter une borne
                  </button>
                )}
              </div>

              <div className="filters">
                <input
                  name="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Rechercher une borne..."
                  aria-label="Rechercher une borne"
                />

                <select
                  name="city"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  aria-label="Filtrer par ville"
                >
                  {cities.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>

                <select
                  name="status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  aria-label="Filtrer par état"
                >
                  {["Tous les états", ...STATUSES].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>

              <p className="muted">{filteredStations.length} borne(s) trouvée(s)</p>

              <div className="station-grid">
                {filteredStations.map((station) => (
                  <StationCard
                    key={station.id}
                    station={station}
                    isAdmin={isAdmin}
                    isFavorite={favorites.includes(station.id)}
                    onToggleFavorite={() => toggleFavorite(station.id)}
                    onEdit={() => setModal({ station })}
                    onDelete={() => deleteStation(station)}
                    onLocate={() => focusStation(station.id)}
                  />
                ))}
              </div>

              {filteredStations.length === 0 && (
                <p className="empty">Aucune borne trouvée.</p>
              )}
            </>
          )}

          {page === "favorites" && (
            <>
              <div className="page-heading">
                <div>
                  <h1>Mes favoris</h1>
                  <p>Les bornes que vous avez enregistrées.</p>
                </div>
              </div>

              {favoriteStations.length === 0 ? (
                <div className="panel empty-state">
                  <p className="empty">
                    Aucun favori pour le moment. Cliquez sur ☆ dans une fiche borne
                    pour l'ajouter ici.
                  </p>
                  <button className="primary-btn" onClick={() => goTo("stations")}>
                    Parcourir les bornes
                  </button>
                </div>
              ) : (
                <div className="station-grid">
                  {favoriteStations.map((station) => (
                    <StationCard
                      key={station.id}
                      station={station}
                      isAdmin={isAdmin}
                      isFavorite
                      onToggleFavorite={() => toggleFavorite(station.id)}
                      onEdit={() => setModal({ station })}
                      onDelete={() => deleteStation(station)}
                      onLocate={() => focusStation(station.id)}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {page === "map" && (
            <>
              <div className="page-heading">
                <div>
                  <h1>Carte des bornes</h1>
                  <p className="muted">
                    Localisez-vous pour trouver les bornes autour de vous.
                  </p>
                </div>
                <button className="primary-btn" onClick={locateUser}>
                  📍 Utiliser ma position
                </button>
              </div>

              {locationError && <p className="error">{locationError}</p>}

              <div className="map-layout">
                <div
                  ref={mapContainerRef}
                  className="map leaflet-map"
                  aria-label="Carte satellite des bornes"
                />

                <div className="panel">
                  <h2>Bornes trouvées</h2>

                  <input
                    name="mapSearch"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Filtrer les bornes..."
                    aria-label="Filtrer les bornes sur la carte"
                  />

                  {nearest && (
                    <div className="nearest-card">
                      <b>La plus proche : {nearest.station.name}</b>
                      <small>
                        {formatDistance(nearest.km)} · {nearest.station.city}
                      </small>
                      <button type="button" onClick={() => focusStation(nearest.station.id)}>
                        Voir sur la carte
                      </button>
                    </div>
                  )}

                  <div className="map-list">
                    {filteredStations.map((station) => (
                      <button
                        type="button"
                        className="map-row"
                        key={station.id}
                        onClick={() => focusStation(station.id)}
                      >
                        <b>{station.name}</b>
                        <small>
                          {station.city} · {formatNumber(station.power)} kW
                          {userLocation && hasCoords(station)
                            ? ` · ${formatDistance(distanceKm(userLocation, station))}`
                            : ""}
                        </small>
                        <Status status={station.status} />
                      </button>
                    ))}
                  </div>

                  {filteredStations.length === 0 && (
                    <p className="empty">Aucune borne ne correspond au filtre.</p>
                  )}
                </div>
              </div>
            </>
          )}

          {page === "statistics" && (
            <>
              <div className="page-heading">
                <div>
                  <h1>Statistiques</h1>
                  <p>État général du réseau de recharge.</p>
                </div>
              </div>

              <div className="stats">
                <Stat title="Total des bornes" value={stations.length} />
                <Stat title="Disponibles" value={available} />
                <Stat title="Occupées" value={occupied} />
                <Stat title="Hors service" value={outOfService} />
              </div>

              <div className="stats">
                <Stat title="Puissance totale" value={`${formatNumber(totalPower)} kW`} />
                <Stat title="Prix moyen" value={`${formatNumber(avgPrice, 2)} DT/kWh`} />
                <Stat title="Taux de disponibilité" value={`${availabilityRate} %`} />
                <Stat title="Villes couvertes" value={cities.length - 1} />
              </div>

              <div className="two-panels">
                <div className="panel">
                  <h2>Bornes par ville</h2>
                  <div className="bar-list">
                    {cityCounts.map((item) => (
                      <div className="bar-row" key={item.name}>
                        <div className="bar-label">
                          <span>{item.name}</span>
                          <b>{item.count}</b>
                        </div>
                        <div className="bar-track">
                          <div
                            className="bar-fill"
                            style={{ width: `${(item.count / maxCityCount) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                    {cityCounts.length === 0 && (
                      <p className="muted">Aucune donnée.</p>
                    )}
                  </div>
                </div>

                <div className="panel">
                  <h2>Répartition par état</h2>

                  <div className="stacked-bar" role="img" aria-label="Répartition des bornes par état">
                    <div className="seg green" style={{ width: `${percent(available)}%` }} />
                    <div className="seg orange" style={{ width: `${percent(occupied)}%` }} />
                    <div className="seg red" style={{ width: `${percent(outOfService)}%` }} />
                  </div>

                  <div className="legend">
                    <span><i className="green" />Disponible ({available})</span>
                    <span><i className="orange" />Occupée ({occupied})</span>
                    <span><i className="red" />Hors service ({outOfService})</span>
                  </div>

                  <h2 className="sub-title">Connecteurs</h2>
                  <div className="bar-list">
                    {connectorCounts.map((item) => (
                      <div className="bar-row" key={item.name}>
                        <div className="bar-label">
                          <span>{item.name}</span>
                          <b>{item.count}</b>
                        </div>
                        <div className="bar-track">
                          <div
                            className="bar-fill alt"
                            style={{ width: `${(item.count / maxConnectorCount) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {page === "users" && isAdmin && (
            <>
              <div className="page-heading">
                <div>
                  <h1>Utilisateurs</h1>
                  <p>{users.length} compte(s) enregistré(s).</p>
                </div>
              </div>

              <div className="panel">
                {users.map((user) => (
                  <div className="user-row" key={user.email}>
                    <b>{user.name}</b>
                    <span>{user.email}</span>
                    <span className={`badge ${user.role === "admin" ? "purple" : "blue"}`}>
                      {user.role === "admin" ? "Administrateur" : "Conducteur"}
                    </span>
                    <button
                      type="button"
                      className="link-danger"
                      onClick={() => deleteUser(user)}
                      disabled={user.email === session.email}
                    >
                      {user.email === session.email ? "Vous" : "Supprimer"}
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </main>

      {modal && (
        <StationModal
          station={modal.station}
          onClose={() => setModal(null)}
          onSave={saveStation}
        />
      )}
    </div>
  );
}

function NavButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      className={`nav-button ${active ? "active" : ""}`}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
    >
      {children}
    </button>
  );
}

function Stat({ title, value }) {
  return (
    <div className="stat-card">
      <p>{title}</p>
      <strong>{value}</strong>
    </div>
  );
}

function Status({ status }) {
  const color =
    status === "Disponible" ? "green" : status === "Occupée" ? "orange" : "red";

  return <span className={`badge ${color}`}>{status}</span>;
}

function StationCard({
  station,
  isAdmin,
  isFavorite,
  onToggleFavorite,
  onEdit,
  onDelete,
  onLocate
}) {
  const power = Number(station.power);
  const price = Number(station.price);

  return (
    <article className="station-card">
      <div className="card-top">
        <span className="station-symbol" aria-hidden="true">⚡</span>
        <div className="card-badges">
          <Status status={station.status} />
          <button
            type="button"
            className={`fav-btn ${isFavorite ? "active" : ""}`}
            onClick={onToggleFavorite}
            aria-pressed={!!isFavorite}
            aria-label={
              isFavorite
                ? `Retirer ${station.name} des favoris`
                : `Ajouter ${station.name} aux favoris`
            }
            title={isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
          >
            {isFavorite ? "★" : "☆"}
          </button>
        </div>
      </div>

      <h3>{station.name}</h3>
      <p className="muted">{station.address}</p>

      <div className="station-details">
        <span>Puissance : <b>{Number.isFinite(power) ? power : 0} kW</b></span>
        <span>Connecteur : <b>{station.connector}</b></span>
        <span>Prix : <b>{Number.isFinite(price) ? price.toFixed(2) : "0.00"} DT/kWh</b></span>
      </div>

      <div className="actions">
        {hasCoords(station) && onLocate && (
          <button type="button" onClick={onLocate}>📍 Localiser</button>
        )}
        {isAdmin && (
          <>
            <button type="button" onClick={onEdit}>Modifier</button>
            <button type="button" className="delete" onClick={onDelete}>
              Supprimer
            </button>
          </>
        )}
      </div>
    </article>
  );
}

function StationModal({ station, onClose, onSave }) {
  return (
    <div className="modal-background" role="dialog" aria-modal="true">
      <form className="modal" onSubmit={onSave}>
        <h2>{station ? "Modifier la borne" : "Ajouter une borne"}</h2>

        <label>
          Nom
          <input name="name" defaultValue={station?.name || ""} required />
        </label>

        <label>
          Ville
          <input name="city" defaultValue={station?.city || ""} required />
        </label>

        <label>
          Adresse
          <input name="address" defaultValue={station?.address || ""} required />
        </label>

        <div className="form-row">
          <label>
            Puissance (kW)
            <input
              name="power"
              type="number"
              min="1"
              step="1"
              defaultValue={station?.power ?? 22}
              required
            />
          </label>

          <label>
            Prix (DT/kWh)
            <input
              name="price"
              type="number"
              min="0"
              step="0.01"
              defaultValue={station?.price ?? 0.45}
              required
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            Latitude
            <input
              name="lat"
              type="number"
              step="any"
              min="-90"
              max="90"
              defaultValue={station?.lat ?? 36.8065}
              required
            />
          </label>

          <label>
            Longitude
            <input
              name="lng"
              type="number"
              step="any"
              min="-180"
              max="180"
              defaultValue={station?.lng ?? 10.1815}
              required
            />
          </label>
        </div>

        <p className="hint">
          Les coordonnées placent la borne sur la carte (Tunis : 36.8065 / 10.1815).
        </p>

        <div className="form-row">
          <label>
            Connecteur
            <select name="connector" defaultValue={station?.connector || "Type 2"}>
              {CONNECTORS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>

          <label>
            Disponibilité
            <select name="status" defaultValue={station?.status || "Disponible"}>
              {STATUSES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="modal-actions">
          <button type="button" onClick={onClose}>Annuler</button>
          <button className="primary-btn" type="submit">Enregistrer</button>
        </div>
      </form>
    </div>
  );
}

export default App;
