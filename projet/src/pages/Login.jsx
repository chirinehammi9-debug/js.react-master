import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BatteryCharging,
  Check,
  Eye,
  EyeOff,
  Leaf,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  UserRound,
  Zap
} from "lucide-react";
import Brand from "../components/Brand.jsx";
import { useApp } from "../context/AppContext.jsx";
import { passwordScore } from "../lib/auth.js";

const DEMO_ACCOUNTS = [
  {
    label: "Conducteur",
    email: "conducteur@evtunisia.tn",
    password: "1234",
    role: "Accès démo"
  },
  {
    label: "Administrateur",
    email: "admin@evtunisia.tn",
    password: "admin123",
    role: "Gestion du réseau"
  }
];

const BENEFITS = [
  {
    icon: MapPin,
    title: "20 bornes dans 14 villes",
    text: "Tunis, Sousse, Djerba, Tozeur… tout le réseau sur une seule carte."
  },
  {
    icon: BatteryCharging,
    title: "Simulez votre recharge",
    text: "Coût, énergie et durée estimés selon votre batterie et la puissance."
  },
  {
    icon: ShieldCheck,
    title: "Vos données restent locales",
    text: "Compte, favoris et historique sont enregistrés dans votre navigateur."
  }
];

export default function Login() {
  const { session, login, register } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState("login");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "conducteur@evtunisia.tn",
    password: "1234",
    confirm: ""
  });

  if (session) {
    return <Navigate to="/" replace />;
  }

  const redirectTo = location.state?.from || "/";

  const update = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));

  const switchMode = (next) => {
    setMode(next);
    setError("");
    if (next === "register") {
      setForm({ name: "", email: "", password: "", confirm: "" });
    } else {
      setForm({
        name: "",
        email: "conducteur@evtunisia.tn",
        password: "1234",
        confirm: ""
      });
    }
  };

  const fillDemo = (account) => {
    setMode("login");
    setError("");
    setForm({ name: "", email: account.email, password: account.password, confirm: "" });
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);

    if (mode === "login") {
      const result = await login({ email: form.email, password: form.password });
      setBusy(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      navigate(redirectTo, { replace: true });
      return;
    }

    if (form.password !== form.confirm) {
      setBusy(false);
      setError("Les deux mots de passe ne correspondent pas.");
      return;
    }

    const result = await register({
      name: form.name,
      email: form.email,
      password: form.password
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    navigate("/", { replace: true });
  };

  const score = passwordScore(form.password);

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <div className="auth-visual-glow" aria-hidden="true" />
        <div className="auth-visual-grid" aria-hidden="true" />

        <div className="auth-visual-top">
          <Brand />
          <span className="auth-visual-tag">
            <Leaf size={13} /> Mobilité électrique
          </span>
        </div>

        <div className="auth-visual-content">
          <p className="eyebrow eyebrow-light">Réseau national de recharge</p>
          <h1>
            Branchez-vous
            <br />
            à la <span>Tunisie</span> qui roule.
          </h1>
          <p className="auth-visual-lead">
            Trouvez une borne disponible, estimez votre recharge et suivez chaque
            kilomètre parcouru en électrique.
          </p>

          <ul className="auth-benefits">
            {BENEFITS.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <span className="auth-benefit-icon">
                  <Icon size={17} />
                </span>
                <span>
                  <strong>{title}</strong>
                  <small>{text}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="auth-visual-stats">
          <div>
            <strong>20</strong>
            <span>bornes actives</span>
          </div>
          <div>
            <strong>14</strong>
            <span>villes couvertes</span>
          </div>
          <div>
            <strong>150</strong>
            <span>kW max</span>
          </div>
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-panel-inner">
          <div className="auth-mobile-brand">
            <Brand />
          </div>

          <div className="auth-heading">
            <span className="auth-heading-mark">
              <Zap size={16} />
            </span>
            <div>
              <p className="eyebrow">{mode === "login" ? "Bon retour" : "Première visite"}</p>
              <h2>{mode === "login" ? "Connectez-vous" : "Créez votre compte"}</h2>
              <p className="muted">
                {mode === "login"
                  ? "Reprenez votre route là où vous l'aviez laissée."
                  : "Quelques secondes suffisent pour rejoindre le réseau."}
              </p>
            </div>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Connexion ou inscription">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={`auth-tab ${mode === "login" ? "active" : ""}`.trim()}
              onClick={() => switchMode("login")}
            >
              Connexion
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={`auth-tab ${mode === "register" ? "active" : ""}`.trim()}
              onClick={() => switchMode("register")}
            >
              Inscription
            </button>
          </div>

          <form className="auth-form" onSubmit={submit} noValidate>
            {mode === "register" ? (
              <label className="field">
                <span>Nom complet</span>
                <span className="field-control">
                  <UserRound size={16} />
                  <input
                    value={form.name}
                    onChange={(event) => update("name", event.target.value)}
                    placeholder="Ex. Sami Ben Amor"
                    autoComplete="name"
                    required
                  />
                </span>
              </label>
            ) : null}

            <label className="field">
              <span>Adresse email</span>
              <span className="field-control">
                <Mail size={16} />
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => update("email", event.target.value)}
                  placeholder="vous@exemple.tn"
                  autoComplete="email"
                  required
                />
              </span>
            </label>

            <label className="field">
              <span>Mot de passe</span>
              <span className="field-control">
                <Lock size={16} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(event) => update("password", event.target.value)}
                  placeholder="••••••••"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  required
                />
                <button
                  type="button"
                  className="field-reveal"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </span>
            </label>

            {mode === "register" ? (
              <>
                {form.password ? (
                  <div className="password-meter" aria-live="polite">
                    <span className={`password-meter-track score-${score}`}>
                      <span />
                    </span>
                    <small>
                      {["Très faible", "Faible", "Correct", "Solide", "Excellent"][score]}
                    </small>
                  </div>
                ) : null}
                <label className="field">
                  <span>Confirmer le mot de passe</span>
                  <span className="field-control">
                    <Lock size={16} />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={form.confirm}
                      onChange={(event) => update("confirm", event.target.value)}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      required
                    />
                  </span>
                </label>
              </>
            ) : null}

            {error ? <p className="form-error">{error}</p> : null}

            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              {busy ? "Un instant…" : mode === "login" ? "Se connecter" : "Créer mon compte"}
              {!busy ? <ArrowRight size={17} /> : null}
            </button>
          </form>

          {mode === "login" ? (
            <div className="demo-block">
              <div className="demo-block-head">
                <span>Comptes de démonstration</span>
                <span className="demo-hint">Cliquez pour remplir</span>
              </div>
              <div className="demo-grid">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    className={`demo-card ${
                      form.email === account.email ? "is-selected" : ""
                    }`.trim()}
                    onClick={() => fillDemo(account)}
                  >
                    <span className="demo-card-top">
                      <strong>{account.label}</strong>
                      {form.email === account.email ? <Check size={14} /> : null}
                    </span>
                    <small>{account.role}</small>
                    <span className="demo-credentials">
                      {account.email}
                      <em>{account.password}</em>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="auth-legal">
              En créant un compte, vous acceptez que vos données de démonstration soient
              stockées localement dans ce navigateur.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
