import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  CalendarDays,
  Check,
  Database,
  Download,
  Heart,
  History,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Moon,
  Save,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  UserRound,
  Zap
} from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { passwordScore } from "../lib/auth.js";
import { formatDate, formatNumber } from "../lib/format.js";
import PageHeader from "../components/PageHeader.jsx";
import Avatar from "../components/Avatar.jsx";
import Toggle from "../components/Toggle.jsx";

function storageSize() {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith("evt"))
      .reduce((total, key) => total + (localStorage.getItem(key)?.length || 0), 0);
  } catch {
    return 0;
  }
}

export default function Profile() {
  const {
    currentUser,
    isAdmin,
    favorites,
    history,
    historyStats,
    preferences,
    updatePreferences,
    updateProfile,
    changePassword,
    resetData,
    logout,
    confirmAction,
    notify
  } = useApp();

  const [identity, setIdentity] = useState({ name: "", email: "" });
  const [identityError, setIdentityError] = useState("");
  const [identitySaved, setIdentitySaved] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirm: ""
  });
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaved, setPasswordSaved] = useState(false);

  const [size, setSize] = useState(0);

  useEffect(() => {
    setIdentity({
      name: currentUser?.name || "",
      email: currentUser?.email || ""
    });
    setSize(storageSize());
  }, [currentUser]);

  const score = passwordScore(passwordForm.newPassword);

  const memberSince = useMemo(
    () => formatDate(currentUser?.createdAt || new Date().toISOString()),
    [currentUser]
  );

  const saveIdentity = (event) => {
    event.preventDefault();
    const result = updateProfile(identity);
    if (!result.ok) {
      setIdentityError(result.error);
      setIdentitySaved(false);
      return;
    }
    setIdentityError("");
    setIdentitySaved(true);
    window.setTimeout(() => setIdentitySaved(false), 2400);
  };

  const savePassword = async (event) => {
    event.preventDefault();
    setPasswordError("");
    setPasswordSaved(false);

    if (passwordForm.newPassword !== passwordForm.confirm) {
      setPasswordError("La confirmation ne correspond pas au nouveau mot de passe.");
      return;
    }

    const result = await changePassword({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword
    });

    if (!result.ok) {
      setPasswordError(result.error);
      return;
    }

    setPasswordForm({ currentPassword: "", newPassword: "", confirm: "" });
    setPasswordSaved(true);
    window.setTimeout(() => setPasswordSaved(false), 2400);
  };

  const exportPersonalData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile: {
        name: currentUser?.name,
        email: currentUser?.email,
        role: currentUser?.role,
        createdAt: currentUser?.createdAt
      },
      favorites,
      history,
      preferences
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ev-tunisia-donnees-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify("Vos données ont été exportées.", "success");
  };

  const askReset = () => {
    confirmAction({
      title: "Réinitialiser l'application ?",
      message:
        "Toutes les données locales seront effacées : comptes, bornes personnalisées, favoris, historique et préférences. Vous serez déconnecté.",
      confirmLabel: "Tout réinitialiser",
      tone: "danger",
      onConfirm: resetData
    });
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="Compte"
        title="Mon profil"
        description="Gérez vos informations, votre mot de passe et vos préférences d'affichage."
      />

      <div className="profile-layout">
        <aside className="profile-side">
          <section className="profile-identity">
            <div className="profile-identity-cover" aria-hidden="true">
              <span />
              <span />
            </div>
            <div className="profile-identity-body">
              <Avatar
                name={currentUser?.name}
                color={currentUser?.avatarColor}
                size="xl"
                className="profile-avatar"
              />
              <h2>{currentUser?.name}</h2>
              <p>{currentUser?.email}</p>
              <span className={`role-badge ${isAdmin ? "role-admin" : "role-driver"}`}>
                {isAdmin ? <ShieldCheck size={13} /> : <Sparkles size={13} />}
                {isAdmin ? "Administrateur" : "Conducteur"}
              </span>
              <p className="profile-since">
                <CalendarDays size={13} /> Membre depuis le {memberSince}
              </p>
            </div>

            <div className="profile-mini-stats">
              <div>
                <Heart size={15} />
                <strong>{favorites.length}</strong>
                <span>favoris</span>
              </div>
              <div>
                <History size={15} />
                <strong>{historyStats.sessions}</strong>
                <span>recharges</span>
              </div>
              <div>
                <Zap size={15} />
                <strong>{formatNumber(historyStats.energy, 0)}</strong>
                <span>kWh</span>
              </div>
            </div>

            <button type="button" className="btn btn-ghost btn-block" onClick={logout}>
              <LogOut size={16} /> Se déconnecter
            </button>
          </section>

          <section className="panel data-panel">
            <header className="panel-head">
              <div>
                <p className="eyebrow">Stockage</p>
                <h2>Données locales</h2>
              </div>
              <Database size={17} />
            </header>
            <p className="data-size">
              <strong>{(size / 1024).toFixed(1)} Ko</strong>
              <span>utilisés dans ce navigateur</span>
            </p>
            <p className="fine-print">
              Aucune donnée n&apos;est envoyée à un serveur. Tout fonctionne hors ligne.
            </p>
            <div className="data-actions">
              <button type="button" className="btn btn-soft btn-sm" onClick={exportPersonalData}>
                <Download size={14} /> Exporter mes données
              </button>
              <button type="button" className="btn btn-danger-soft btn-sm" onClick={askReset}>
                <Trash2 size={14} /> Réinitialiser
              </button>
            </div>
          </section>
        </aside>

        <div className="profile-main">
          <section className="panel">
            <header className="panel-head">
              <div>
                <p className="eyebrow">Identité</p>
                <h2>Informations personnelles</h2>
              </div>
              <UserRound size={17} />
            </header>

            <form className="form-grid" onSubmit={saveIdentity}>
              <label className="field">
                <span>Nom complet</span>
                <span className="field-control">
                  <UserRound size={15} />
                  <input
                    value={identity.name}
                    onChange={(event) =>
                      setIdentity((previous) => ({ ...previous, name: event.target.value }))
                    }
                    required
                  />
                </span>
              </label>

              <label className="field">
                <span>Adresse email</span>
                <span className="field-control">
                  <Mail size={15} />
                  <input
                    type="email"
                    value={identity.email}
                    onChange={(event) =>
                      setIdentity((previous) => ({ ...previous, email: event.target.value }))
                    }
                    required
                  />
                </span>
              </label>

              {identityError ? <p className="form-error field-full">{identityError}</p> : null}

              <div className="form-actions field-full">
                {identitySaved ? (
                  <span className="save-confirm">
                    <Check size={14} /> Profil mis à jour
                  </span>
                ) : null}
                <button type="submit" className="btn btn-primary">
                  <Save size={15} /> Enregistrer
                </button>
              </div>
            </form>
          </section>

          <section className="panel">
            <header className="panel-head">
              <div>
                <p className="eyebrow">Sécurité</p>
                <h2>Mot de passe</h2>
              </div>
              <KeyRound size={17} />
            </header>

            <form className="form-grid" onSubmit={savePassword}>
              <label className="field field-full">
                <span>Mot de passe actuel</span>
                <span className="field-control">
                  <Lock size={15} />
                  <input
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(event) =>
                      setPasswordForm((previous) => ({
                        ...previous,
                        currentPassword: event.target.value
                      }))
                    }
                    autoComplete="current-password"
                    required
                  />
                </span>
              </label>

              <label className="field">
                <span>Nouveau mot de passe</span>
                <span className="field-control">
                  <Lock size={15} />
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(event) =>
                      setPasswordForm((previous) => ({
                        ...previous,
                        newPassword: event.target.value
                      }))
                    }
                    autoComplete="new-password"
                    required
                  />
                </span>
              </label>

              <label className="field">
                <span>Confirmer le mot de passe</span>
                <span className="field-control">
                  <Lock size={15} />
                  <input
                    type="password"
                    value={passwordForm.confirm}
                    onChange={(event) =>
                      setPasswordForm((previous) => ({
                        ...previous,
                        confirm: event.target.value
                      }))
                    }
                    autoComplete="new-password"
                    required
                  />
                </span>
              </label>

              {passwordForm.newPassword ? (
                <div className="password-meter field-full" aria-live="polite">
                  <span className={`password-meter-track score-${score}`}>
                    <span />
                  </span>
                  <small>{["Très faible", "Faible", "Correct", "Solide", "Excellent"][score]}</small>
                </div>
              ) : null}

              {passwordError ? <p className="form-error field-full">{passwordError}</p> : null}

              <div className="form-actions field-full">
                {passwordSaved ? (
                  <span className="save-confirm">
                    <Check size={14} /> Mot de passe modifié
                  </span>
                ) : null}
                <button type="submit" className="btn btn-primary">
                  <KeyRound size={15} /> Mettre à jour
                </button>
              </div>
            </form>
          </section>

          <section className="panel">
            <header className="panel-head">
              <div>
                <p className="eyebrow">Confort</p>
                <h2>Préférences</h2>
              </div>
              <Sparkles size={17} />
            </header>

            <div className="preference-block">
              <span className="preference-label">Thème de l&apos;interface</span>
              <div className="theme-switch" role="group" aria-label="Choisir le thème">
                <button
                  type="button"
                  className={`theme-option ${preferences.theme === "light" ? "is-active" : ""}`.trim()}
                  onClick={() => updatePreferences({ theme: "light" })}
                >
                  <Sun size={16} /> Clair
                </button>
                <button
                  type="button"
                  className={`theme-option ${preferences.theme === "dark" ? "is-active" : ""}`.trim()}
                  onClick={() => updatePreferences({ theme: "dark" })}
                >
                  <Moon size={16} /> Sombre
                </button>
              </div>
            </div>

            <div className="toggle-stack">
              <Toggle
                id="pref-notifications"
                label="Notifications de recharge"
                description="Recevoir une alerte de fin de recharge et les nouveautés du réseau."
                checked={preferences.notifications}
                onChange={(value) => {
                  updatePreferences({ notifications: value });
                  notify(
                    value ? "Notifications activées." : "Notifications désactivées.",
                    "info"
                  );
                }}
              />
              <Toggle
                id="pref-motion"
                label="Réduire les animations"
                description="Limiter les transitions et effets de mouvement dans l'interface."
                checked={preferences.reduceMotion}
                onChange={(value) => updatePreferences({ reduceMotion: value })}
              />
            </div>
          </section>

          <section className="panel about-panel">
            <header className="panel-head">
              <div>
                <p className="eyebrow">À propos</p>
                <h2>EV Tunisia</h2>
              </div>
              <span className="brand-mark small" aria-hidden="true">
                <Zap size={16} />
              </span>
            </header>
            <p>
              Application de démonstration du réseau de recharge électrique tunisien. Les
              données, disponibilités et sessions sont simulées et stockées uniquement dans
              votre navigateur.
            </p>
            <div className="about-badges">
              <span><Bell size={13} /> Version démo</span>
              <span><ShieldCheck size={13} /> 100 % local</span>
              <span><Zap size={13} /> React + Leaflet</span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
