# ⚡ EV Tunisia — Réseau de recharge électrique

Application web de **localisation et de gestion des bornes de recharge en Tunisie** :
carte interactive, disponibilités, simulateur de recharge, favoris, statistiques,
historique personnel et espace d'administration.

Interface en français, responsive (mobile → desktop), thèmes clair et sombre,
données de démonstration stockées **uniquement dans le navigateur** (aucun backend).

## 🚀 Démarrage

```bash
npm install
npm run dev      # serveur de développement
npm run build    # build de production dans dist/
npm run preview  # prévisualise le build
```

## 🔑 Comptes de démonstration

| Rôle           | Email                     | Mot de passe |
| -------------- | ------------------------- | ------------ |
| Conducteur     | `conducteur@evtunisia.tn` | `1234`       |
| Administrateur | `admin@evtunisia.tn`      | `admin123`   |
| Conducteur     | `amine@evtunisia.tn`      | `amine1234`  |
| Conductrice    | `ines@evtunisia.tn`       | `ines1234`   |
| Conducteur     | `karim@evtunisia.tn`      | `karim1234`  |

L'écran de connexion propose aussi des cartes de démonstration cliquables qui
remplissent automatiquement le formulaire.

## 📄 Pages

- **Tableau de bord** — indicateurs du réseau, borne la plus proche, état
  temps réel, dernières recharges, raccourcis.
- **Bornes de recharge** — recherche, filtres (ville, état, connecteur,
  puissance), tri, export CSV, ajout de borne pour les admins.
- **Carte du réseau** — Leaflet (plan / satellite), géolocalisation, marqueurs
  colorés par état, popups → fiche borne.
- **Favoris** — bornes enregistrées via le cœur, persistées localement.
- **Statistiques** — couverture par ville, répartition par opérateur, états,
  puissances installées, connecteurs, grille tarifaire et bilan personnel.
- **Mes recharges** — session en cours en temps réel (simulée), historique
  détaillé, export CSV, réinitialisation.
- **Mon profil** — identité, mot de passe (haché SHA-256), thème, réduction des
  animations, export des données, réinitialisation complète.
- **Utilisateurs** *(admin)* — création, changement de rôle et suppression de
  comptes.

## 🗂 Structure du projet

```
index.html              # point d'entrée HTML + polices + manifest
public/                 # favicon, manifest PWA
src/
  main.jsx              # bootstrap React
  App.jsx               # routes, guards auth/admin, overlays globaux
  styles.css            # design system complet + responsive + thème sombre
  components/           # Sidebar, Topbar, StationCard, StationDrawer,
                        # StationFormModal, ChargingWidget, Modal, Toast…
  context/AppContext.jsx# auth, CRUD bornes/utilisateurs, favoris, sessions,
                        # préférences, toasts, confirmations
  pages/                # Dashboard, Stations, MapPage, Favorites,
                        # Statistics, Sessions, Profile, Users, Login, NotFound
  data/                 # bornes de démo, utilisateurs, constantes
  lib/                  # storage, auth (SHA-256), geo, charging, format, export
  hooks/                # useDialog…
```

## 🛠 Techniques

React 18 · React Router 7 · Vite 6 · Leaflet (OpenStreetMap + Esri satellite) ·
lucide-react · CSS moderne (grid, flexbox, custom properties, media queries) ·
accessibilité (aria-labels, focus visible, navigation clavier, `aria-live`).

Persistance : `localStorage` avec clés versionnées (`evt:*:v2`), migration des
anciennes données et hachage des mots de passe via l'API Web Crypto.
