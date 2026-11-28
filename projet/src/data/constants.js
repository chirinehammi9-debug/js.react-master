export const STATUSES = ["Disponible", "Occupée", "Hors service"];

export const STATUS_META = {
  Disponible: { tone: "green", label: "Disponible", color: "#0e9f6e" },
  Occupée: { tone: "orange", label: "Occupée", color: "#d97706" },
  "Hors service": { tone: "red", label: "Hors service", color: "#c2413a" }
};

export const CONNECTORS = ["Type 2", "CCS", "CHAdeMO"];

export const CONNECTOR_META = {
  "Type 2": { label: "Type 2", detail: "Jusqu'à 22 kW", color: "#0e9f6e" },
  CCS: { label: "CCS", detail: "Charge rapide DC", color: "#2f6fed" },
  CHAdeMO: { label: "CHAdeMO", detail: "Charge rapide DC", color: "#8b5cf6" }
};

export const AMENITIES = [
  "Parking",
  "Café",
  "Wi-Fi",
  "Toilettes",
  "Boutique",
  "Restaurant",
  "Lounge",
  "Paiement carte"
];

export const POWER_OPTIONS = [
  { value: "all", label: "Toutes les puissances" },
  { value: "11", label: "Jusqu'à 11 kW" },
  { value: "22", label: "22 kW" },
  { value: "50", label: "50 kW" },
  { value: "60", label: "60 kW et +" }
];

export const SORT_OPTIONS = [
  { value: "recommended", label: "Recommandé" },
  { value: "distance", label: "Plus proche" },
  { value: "price", label: "Prix croissant" },
  { value: "power", label: "Puissance décroissante" },
  { value: "rating", label: "Mieux notées" }
];

export const NAV_ITEMS = [
  { section: "Explorer", items: [
    { to: "/", label: "Tableau de bord", icon: "dashboard" },
    { to: "/bornes", label: "Bornes de recharge", icon: "stations" },
    { to: "/carte", label: "Carte du réseau", icon: "map" },
    { to: "/favoris", label: "Favoris", icon: "heart", badge: "favorites" }
  ] },
  { section: "Analyse", items: [
    { to: "/statistiques", label: "Statistiques", icon: "stats" },
    { to: "/sessions", label: "Mes recharges", icon: "history" }
  ] },
  { section: "Compte", items: [
    { to: "/profil", label: "Mon profil", icon: "user" },
    { to: "/admin/utilisateurs", label: "Utilisateurs", icon: "users", admin: true }
  ] }
];

export const THEME_OPTIONS = [
  { value: "light", label: "Clair" },
  { value: "dark", label: "Sombre" }
];
