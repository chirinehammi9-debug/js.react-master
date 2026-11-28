import { useMemo, useState } from "react";
import {
  CalendarDays,
  Lock,
  Mail,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  UserRound,
  Users as UsersIcon
} from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { formatDate } from "../lib/format.js";
import PageHeader from "../components/PageHeader.jsx";
import StatCard from "../components/StatCard.jsx";
import Avatar from "../components/Avatar.jsx";
import Modal from "../components/Modal.jsx";
import EmptyState from "../components/EmptyState.jsx";

const EMPTY_FORM = { name: "", email: "", password: "", role: "conducteur" };

export default function Users() {
  const {
    users,
    currentUser,
    addUser,
    updateUserRole,
    deleteUser,
    confirmAction
  } = useApp();

  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const admins = users.filter((user) => user.role === "admin").length;
  const drivers = users.length - admins;
  const thisMonth = users.filter((user) => {
    const date = new Date(user.createdAt);
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  }).length;

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return [...users]
      .filter((user) => {
        if (term && !`${user.name} ${user.email}`.toLowerCase().includes(term)) return false;
        if (roleFilter !== "all" && user.role !== roleFilter) return false;
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [users, query, roleFilter]);

  const openModal = () => {
    setForm(EMPTY_FORM);
    setError("");
    setModalOpen(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    const result = await addUser(form);
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setModalOpen(false);
    setForm(EMPTY_FORM);
  };

  const askDelete = (user) => {
    confirmAction({
      title: "Supprimer ce compte ?",
      message: `Le compte de ${user.name} (${user.email}) sera définitivement supprimé de ce navigateur.`,
      confirmLabel: "Supprimer le compte",
      tone: "danger",
      onConfirm: () => deleteUser(user.email)
    });
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="Administration"
        title="Gestion des utilisateurs"
        description="Créez des comptes, attribuez les rôles et gardez le contrôle sur les accès à la plateforme."
      >
        <button type="button" className="btn btn-primary" onClick={openModal}>
          <UserPlus size={16} /> Nouvel utilisateur
        </button>
      </PageHeader>

      <div className="stats-grid">
        <StatCard
          icon={<UsersIcon size={18} />}
          label="Comptes totaux"
          value={users.length}
          hint="utilisateurs enregistrés"
          tone="green"
        />
        <StatCard
          icon={<ShieldCheck size={18} />}
          label="Administrateurs"
          value={admins}
          hint="accès complet au réseau"
          tone="lime"
        />
        <StatCard
          icon={<UserRound size={18} />}
          label="Conducteurs"
          value={drivers}
          hint="comptes de recharge"
          tone="blue"
        />
        <StatCard
          icon={<CalendarDays size={18} />}
          label="Ce mois-ci"
          value={thisMonth}
          hint="nouvelles inscriptions"
          tone="amber"
        />
      </div>

      <section className="panel">
        <div className="users-toolbar">
          <div className="filter-search">
            <Search size={16} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher un nom ou un email…"
              aria-label="Rechercher un utilisateur"
            />
          </div>
          <div className="segmented">
            {[
              { value: "all", label: "Tous" },
              { value: "admin", label: "Admins" },
              { value: "conducteur", label: "Conducteurs" }
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                className={`segmented-btn ${roleFilter === option.value ? "is-active" : ""}`.trim()}
                onClick={() => setRoleFilter(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length ? (
          <div className="history-table-wrap">
            <table className="data-table users-table">
              <thead>
                <tr>
                  <th>Utilisateur</th>
                  <th>Email</th>
                  <th>Inscription</th>
                  <th>Rôle</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((user) => {
                  const isSelf = user.email === currentUser?.email;
                  return (
                    <tr key={user.id} className={isSelf ? "is-self" : ""}>
                      <td>
                        <span className="table-user">
                          <Avatar name={user.name} color={user.avatarColor} size="sm" />
                          <span>
                            <strong>
                              {user.name}
                              {isSelf ? <em className="self-tag">Vous</em> : null}
                            </strong>
                            <small>{user.role === "admin" ? "Administrateur" : "Conducteur"}</small>
                          </span>
                        </span>
                      </td>
                      <td>
                        <span className="table-email">
                          <Mail size={13} /> {user.email}
                        </span>
                      </td>
                      <td>{formatDate(user.createdAt)}</td>
                      <td>
                        <select
                          className="role-select"
                          value={user.role}
                          onChange={(event) => updateUserRole(user.email, event.target.value)}
                          disabled={isSelf}
                          aria-label={`Rôle de ${user.name}`}
                        >
                          <option value="conducteur">Conducteur</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="table-actions">
                        <button
                          type="button"
                          className="icon-btn icon-btn-danger"
                          onClick={() => askDelete(user)}
                          disabled={isSelf}
                          aria-label={`Supprimer ${user.name}`}
                          title={isSelf ? "Vous ne pouvez pas supprimer votre propre compte" : "Supprimer"}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={<Search size={22} />}
            title="Aucun utilisateur trouvé"
            description="Modifiez votre recherche ou créez un nouveau compte pour le réseau."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={openModal}>
                <UserPlus size={14} /> Créer un compte
              </button>
            }
          />
        )}

        <p className="fine-print users-note">
          Les rôles administrateur donnent accès à la création, la modification et la
          suppression des bornes du réseau. Vous ne pouvez pas modifier votre propre rôle.
        </p>
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Nouvel utilisateur"
        description="Créez un accès conducteur ou administrateur. Le mot de passe est conservé sous forme hachée."
        size="md"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>
              Annuler
            </button>
            <button type="submit" form="add-user-form" className="btn btn-primary" disabled={saving}>
              <UserPlus size={15} /> {saving ? "Création…" : "Créer le compte"}
            </button>
          </>
        }
      >
        <form id="add-user-form" className="form-grid" onSubmit={submit}>
          <label className="field">
            <span>Nom complet</span>
            <span className="field-control">
              <UserRound size={15} />
              <input
                value={form.name}
                onChange={(event) =>
                  setForm((previous) => ({ ...previous, name: event.target.value }))
                }
                placeholder="Ex. Nadia Ben Youssef"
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
                value={form.email}
                onChange={(event) =>
                  setForm((previous) => ({ ...previous, email: event.target.value }))
                }
                placeholder="nadia@exemple.tn"
                required
              />
            </span>
          </label>

          <label className="field">
            <span>Mot de passe</span>
            <span className="field-control">
              <Lock size={15} />
              <input
                type="password"
                value={form.password}
                onChange={(event) =>
                  setForm((previous) => ({ ...previous, password: event.target.value }))
                }
                placeholder="6 caractères minimum"
                minLength={6}
                required
              />
            </span>
          </label>

          <label className="field">
            <span>Rôle</span>
            <select
              value={form.role}
              onChange={(event) =>
                setForm((previous) => ({ ...previous, role: event.target.value }))
              }
            >
              <option value="conducteur">Conducteur</option>
              <option value="admin">Administrateur</option>
            </select>
          </label>

          {error ? <p className="form-error field-full">{error}</p> : null}
        </form>
      </Modal>
    </div>
  );
}
