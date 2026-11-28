import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { AMENITIES, CONNECTORS, STATUSES } from "../data/constants.js";
import { useApp } from "../context/AppContext.jsx";
import Modal from "./Modal.jsx";

const DEFAULT_FORM = {
  name: "",
  operator: "EV Tunisia",
  city: "Tunis",
  address: "",
  lat: 36.8065,
  lng: 10.1815,
  power: 22,
  price: 0.45,
  connector: "Type 2",
  connectors: ["Type 2"],
  status: "Disponible",
  spots: 1,
  totalSpots: 1,
  hours: "24/7",
  amenities: []
};

export default function StationFormModal() {
  const { stationForm, closeStationForm, addStation, updateStation, stations, notify } = useApp();
  const [form, setForm] = useState(DEFAULT_FORM);
  const [error, setError] = useState("");

  const editing = stationForm?.mode === "edit";
  const station = stationForm?.station;

  useEffect(() => {
    if (!stationForm) return;
    if (station) {
      setForm({
        ...DEFAULT_FORM,
        ...station,
        connectors: station.connectors?.length ? station.connectors : [station.connector || "Type 2"],
        amenities: station.amenities || []
      });
    } else {
      setForm({ ...DEFAULT_FORM, connectors: ["Type 2"], amenities: [] });
    }
    setError("");
  }, [stationForm, station]);

  if (!stationForm) return null;

  const update = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));

  const toggleConnector = (connector) => {
    setForm((previous) => {
      const exists = previous.connectors.includes(connector);
      const connectors = exists
        ? previous.connectors.filter((item) => item !== connector)
        : [...previous.connectors, connector];
      const nextConnector = connectors.includes(previous.connector)
        ? previous.connector
        : connectors[0] || previous.connector;
      return { ...previous, connectors, connector: nextConnector };
    });
  };

  const toggleAmenity = (amenity) => {
    setForm((previous) => ({
      ...previous,
      amenities: previous.amenities.includes(amenity)
        ? previous.amenities.filter((item) => item !== amenity)
        : [...previous.amenities, amenity]
    }));
  };

  const submit = (event) => {
    event.preventDefault();
    setError("");

    const lat = Number(form.lat);
    const lng = Number(form.lng);
    const power = Number(form.power);
    const price = Number(form.price);
    const spots = Number(form.spots);
    const totalSpots = Number(form.totalSpots);

    if (!form.name.trim() || !form.city.trim() || !form.address.trim()) {
      setError("Le nom, la ville et l'adresse sont obligatoires.");
      return;
    }
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setError("La latitude doit être comprise entre -90 et 90.");
      return;
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      setError("La longitude doit être comprise entre -180 et 180.");
      return;
    }
    if (!Number.isFinite(power) || power <= 0) {
      setError("La puissance doit être supérieure à 0 kW.");
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setError("Le prix ne peut pas être négatif.");
      return;
    }
    if (!form.connectors.length) {
      setError("Sélectionnez au moins un type de connecteur.");
      return;
    }
    if (!Number.isFinite(totalSpots) || totalSpots < 1) {
      setError("Le nombre total de places doit être au moins 1.");
      return;
    }
    if (!Number.isFinite(spots) || spots < 0 || spots > totalSpots) {
      setError("Les places libres doivent être comprises entre 0 et le total.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      operator: form.operator.trim() || "Réseau EV Tunisia",
      city: form.city.trim(),
      address: form.address.trim(),
      lat,
      lng,
      power,
      price,
      connector: form.connector,
      connectors: form.connectors,
      status: form.status,
      spots,
      totalSpots,
      hours: form.hours.trim() || "24/7",
      amenities: form.amenities
    };

    if (editing && station) {
      updateStation(station.id, payload);
    } else {
      addStation(payload);
    }
    closeStationForm();
  };

  return (
    <Modal
      open
      onClose={closeStationForm}
      title={editing ? "Modifier la borne" : "Ajouter une borne"}
      description={
        editing
          ? "Mettez à jour les informations du point de recharge."
          : "Renseignez les caractéristiques du nouveau point de recharge."
      }
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={closeStationForm}>
            Annuler
          </button>
          <button type="submit" form="station-form" className="btn btn-primary">
            <Save size={16} />
            {editing ? "Enregistrer" : "Créer la borne"}
          </button>
        </>
      }
    >
      <form id="station-form" className="form-grid" onSubmit={submit}>
        {error ? <p className="form-error">{error}</p> : null}

        <label className="field field-full">
          <span>Nom de la borne</span>
          <input
            value={form.name}
            onChange={(event) => update("name", event.target.value)}
            placeholder="Ex. EV Tunisia — Lac 2"
            required
          />
        </label>

        <label className="field">
          <span>Opérateur</span>
          <input
            value={form.operator}
            onChange={(event) => update("operator", event.target.value)}
            list="operators"
          />
          <datalist id="operators">
            {[...new Set(stations.map((item) => item.operator))].map((operator) => (
              <option key={operator} value={operator} />
            ))}
          </datalist>
        </label>

        <label className="field">
          <span>Ville</span>
          <input
            value={form.city}
            onChange={(event) => update("city", event.target.value)}
            list="cities"
            required
          />
          <datalist id="cities">
            {[...new Set(stations.map((item) => item.city))].map((city) => (
              <option key={city} value={city} />
            ))}
          </datalist>
        </label>

        <label className="field field-full">
          <span>Adresse</span>
          <input
            value={form.address}
            onChange={(event) => update("address", event.target.value)}
            placeholder="Rue, quartier, repère"
            required
          />
        </label>

        <label className="field">
          <span>Latitude</span>
          <input
            type="number"
            step="any"
            min="-90"
            max="90"
            value={form.lat}
            onChange={(event) => update("lat", event.target.value)}
            required
          />
        </label>

        <label className="field">
          <span>Longitude</span>
          <input
            type="number"
            step="any"
            min="-180"
            max="180"
            value={form.lng}
            onChange={(event) => update("lng", event.target.value)}
            required
          />
        </label>

        <label className="field">
          <span>Puissance (kW)</span>
          <input
            type="number"
            min="1"
            step="1"
            value={form.power}
            onChange={(event) => update("power", event.target.value)}
            required
          />
        </label>

        <label className="field">
          <span>Prix (DT/kWh)</span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={(event) => update("price", event.target.value)}
            required
          />
        </label>

        <label className="field">
          <span>État</span>
          <select value={form.status} onChange={(event) => update("status", event.target.value)}>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Horaires</span>
          <input
            value={form.hours}
            onChange={(event) => update("hours", event.target.value)}
            placeholder="24/7 ou 08:00 – 20:00"
          />
        </label>

        <label className="field">
          <span>Places libres</span>
          <input
            type="number"
            min="0"
            step="1"
            value={form.spots}
            onChange={(event) => update("spots", event.target.value)}
          />
        </label>

        <label className="field">
          <span>Total des places</span>
          <input
            type="number"
            min="1"
            step="1"
            value={form.totalSpots}
            onChange={(event) => update("totalSpots", event.target.value)}
          />
        </label>

        <fieldset className="field field-full choice-group">
          <legend>Connecteurs disponibles</legend>
          <div className="choice-row">
            {CONNECTORS.map((connector) => (
              <label key={connector} className={`choice ${form.connectors.includes(connector) ? "is-checked" : ""}`.trim()}>
                <input
                  type="checkbox"
                  checked={form.connectors.includes(connector)}
                  onChange={() => toggleConnector(connector)}
                />
                {connector}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="field field-full">
          <span>Connecteur principal</span>
          <select value={form.connector} onChange={(event) => update("connector", event.target.value)}>
            {form.connectors.map((connector) => (
              <option key={connector} value={connector}>{connector}</option>
            ))}
          </select>
        </label>

        <fieldset className="field field-full choice-group">
          <legend>Équipements</legend>
          <div className="choice-row">
            {AMENITIES.map((amenity) => (
              <label key={amenity} className={`choice ${form.amenities.includes(amenity) ? "is-checked" : ""}`.trim()}>
                <input
                  type="checkbox"
                  checked={form.amenities.includes(amenity)}
                  onChange={() => toggleAmenity(amenity)}
                />
                {amenity}
              </label>
            ))}
          </div>
        </fieldset>

        <p className="fine-print field-full">
          Astuce : les coordonnées de Tunis sont 36.8065 / 10.1815. Les modifications sont enregistrées
          localement et visibles immédiatement sur la carte.
        </p>
      </form>
    </Modal>
  );
}
