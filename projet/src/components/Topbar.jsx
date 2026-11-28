import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, Moon, Search, Sun } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import Avatar from "./Avatar.jsx";

const LABELS = {
  "/": "Tableau de bord",
  "/bornes": "Bornes de recharge",
  "/carte": "Carte du réseau",
  "/favoris": "Favoris",
  "/statistiques": "Statistiques",
  "/sessions": "Mes recharges",
  "/profil": "Mon profil",
  "/admin/utilisateurs": "Utilisateurs"
};

export default function Topbar({ onOpenMenu }) {
  const { currentUser, preferences, toggleTheme } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const label = LABELS[location.pathname] || "EV Tunisia";

  const submitSearch = (event) => {
    event.preventDefault();
    const value = query.trim();
    navigate(value ? `/bornes?q=${encodeURIComponent(value)}` : "/bornes");
    setQuery("");
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn menu-btn"
          onClick={onOpenMenu}
          aria-label="Ouvrir le menu"
        >
          <Menu size={20} />
        </button>
        <div className="breadcrumb">
          <span>EV Tunisia</span>
          <span className="breadcrumb-sep">/</span>
          <strong>{label}</strong>
        </div>
      </div>

      <div className="topbar-right">
        <form className="global-search" onSubmit={submitSearch} role="search">
          <Search size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher une borne, une ville…"
            aria-label="Rechercher une borne ou une ville"
          />
          <kbd>↵</kbd>
        </form>

        <span className="service-pill">
          <span className="service-dot" />
          Réseau opérationnel
        </span>

        <button
          type="button"
          className="icon-btn theme-btn"
          onClick={toggleTheme}
          aria-label={preferences.theme === "dark" ? "Passer en mode clair" : "Passer en mode sombre"}
          title={preferences.theme === "dark" ? "Mode clair" : "Mode sombre"}
        >
          {preferences.theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <Link to="/profil" className="topbar-avatar" aria-label="Ouvrir mon profil">
          <Avatar name={currentUser?.name} color={currentUser?.avatarColor} size="sm" />
        </Link>
      </div>
    </header>
  );
}
