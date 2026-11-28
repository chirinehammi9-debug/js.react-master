import { Link } from "react-router-dom";
import { ArrowRight, Heart, MapPin, Sparkles } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import PageHeader from "../components/PageHeader.jsx";
import StationCard from "../components/StationCard.jsx";
import EmptyState from "../components/EmptyState.jsx";

export default function Favorites() {
  const { favoriteStations, stations, favorites } = useApp();
  const available = favoriteStations.filter((station) => station.status === "Disponible").length;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Votre sélection"
        title="Bornes favorites"
        description="Retrouvez en un clin d'œil les bornes que vous avez sauvegardées pour vos trajets habituels."
      >
        <Link to="/bornes" className="btn btn-primary">
          <MapPin size={16} /> Parcourir le réseau
        </Link>
      </PageHeader>

      {favoriteStations.length ? (
        <>
          <div className="favorites-summary">
            <span className="favorites-summary-icon">
              <Heart size={18} fill="currentColor" />
            </span>
            <div>
              <strong>
                {favorites.length} borne{favorites.length > 1 ? "s" : ""} sauvegardée
                {favorites.length > 1 ? "s" : ""}
              </strong>
              <span>
                {available} disponible{available > 1 ? "s" : ""} sur {stations.length} au total.
              </span>
            </div>
            <span className="favorites-tip">
              <Sparkles size={14} /> Astuce : ouvrez une fiche pour comparer les tarifs.
            </span>
          </div>

          <div className="station-grid">
            {favoriteStations.map((station) => (
              <StationCard key={station.id} station={station} />
            ))}
          </div>
        </>
      ) : (
        <EmptyState
          icon={<Heart size={24} />}
          title="Aucun favori pour le moment"
          description="Cliquez sur le cœur d'une borne pour la retrouver ici. Pratique pour vos trajets quotidiens ou vos week-ends."
          action={
            <Link to="/bornes" className="btn btn-primary btn-sm">
              Découvrir les bornes <ArrowRight size={14} />
            </Link>
          }
        />
      )}
    </div>
  );
}
