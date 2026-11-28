// Données de départ du réseau EV Tunisia
export const initialStations = [
  {
    id: 1,
    name: "EV Tunisia - Lac 1",
    city: "Tunis",
    address: "Les Berges du Lac 1, Tunis",
    power: 22,
    price: 0.45,
    status: "Disponible",
    connector: "Type 2",
    lat: 36.8438,
    lng: 10.255
  },
  {
    id: 2,
    name: "Charge & Go - Centre",
    city: "Tunis",
    address: "Avenue Habib Bourguiba, Tunis",
    power: 50,
    price: 0.6,
    status: "Occupée",
    connector: "CCS",
    lat: 36.8008,
    lng: 10.1806
  },
  {
    id: 3,
    name: "EV Sousse Marina",
    city: "Sousse",
    address: "Port El Kantaoui, Sousse",
    power: 22,
    price: 0.4,
    status: "Disponible",
    connector: "Type 2",
    lat: 35.8754,
    lng: 10.595
  },
  {
    id: 4,
    name: "Sfax Energie",
    city: "Sfax",
    address: "Route de Tunis, Sfax",
    power: 60,
    price: 0.55,
    status: "Hors service",
    connector: "CCS",
    lat: 34.7406,
    lng: 10.7603
  },
  {
    id: 5,
    name: "Borne Hammamet",
    city: "Nabeul",
    address: "Centre-ville, Hammamet",
    power: 22,
    price: 0.42,
    status: "Disponible",
    connector: "Type 2",
    lat: 36.4002,
    lng: 10.6155
  }
];

export const demoUsers = [
  {
    name: "Conducteur Demo",
    email: "conducteur@evtunisia.tn",
    password: "1234",
    role: "conducteur"
  },
  {
    name: "Administrateur",
    email: "admin@evtunisia.tn",
    password: "admin123",
    role: "admin"
  }
];

export const STATUSES = ["Disponible", "Occupée", "Hors service"];
export const CONNECTORS = ["Type 2", "CCS", "CHAdeMO"];

export const PAGE_LABELS = {
  dashboard: "Tableau de bord",
  stations: "Bornes de recharge",
  map: "Carte des bornes",
  favorites: "Favoris",
  statistics: "Statistiques",
  users: "Utilisateurs"
};
