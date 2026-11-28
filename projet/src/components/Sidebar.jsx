import { useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  BarChart3,
  Heart,
  History,
  LayoutDashboard,
  LogOut,
  Map,
  MapPin,
  UserRound,
  Users,
  X
} from "lucide-react";
import { NAV_ITEMS } from "../data/constants.js";
import { useApp } from "../context/AppContext.jsx";
import Avatar from "./Avatar.jsx";
import Brand from "./Brand.jsx";

const ICONS = {
  dashboard: LayoutDashboard,
  stations: MapPin,
  map: Map,
  heart: Heart,
  stats: BarChart3,
  history: History,
  user: UserRound,
  users: Users
};

export default function Sidebar({ open, onClose }) {
  const { currentUser, isAdmin, favorites, logout } = useApp();
  const location = useLocation();

  useEffect(() => {
    onClose?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  return (
    <>
      {open ? <div className="sidebar-scrim" onClick={onClose} aria-hidden="true" /> : null}
      <aside className={`sidebar ${open ? "is-open" : ""}`.trim()}>
        <div className="sidebar-head">
          <Brand />
          <button
            type="button"
            className="icon-btn sidebar-close"
            onClick={onClose}
            aria-label="Fermer le menu"
          >
            <X size={19} />
          </button>
        </div>

        <div className="sidebar-role">
          <span className={`role-dot ${isAdmin ? "admin" : ""}`.trim()} />
          <span>{isAdmin ? "Espace administrateur" : "Espace conducteur"}</span>
        </div>

        <nav className="sidebar-nav" aria-label="Navigation principale">
          {NAV_ITEMS.map((group) => {
            const items = group.items.filter((item) => !item.admin || isAdmin);
            if (!items.length) return null;
            return (
              <div className="nav-group" key={group.section}>
                <p className="nav-group-label">{group.section}</p>
                {items.map((item) => {
                  const Icon = ICONS[item.icon] || LayoutDashboard;
                  const badge = item.badge === "favorites" ? favorites.length : 0;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === "/"}
                      className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`.trim()}
                    >
                      <Icon size={18} strokeWidth={2} />
                      <span>{item.label}</span>
                      {badge > 0 ? <span className="nav-badge">{badge}</span> : null}
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <Avatar
              name={currentUser?.name}
              color={currentUser?.avatarColor}
              size="sm"
            />
            <div className="sidebar-user-text">
              <strong>{currentUser?.name}</strong>
              <span>{isAdmin ? "Administrateur" : "Conducteur"}</span>
            </div>
            <button
              type="button"
              className="icon-btn icon-btn-dark"
              onClick={logout}
              aria-label="Se déconnecter"
              title="Se déconnecter"
            >
              <LogOut size={17} />
            </button>
          </div>
          <p className="sidebar-note">Données de démonstration stockées localement.</p>
        </div>
      </aside>
    </>
  );
}
