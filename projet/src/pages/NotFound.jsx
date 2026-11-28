import { Link } from "react-router-dom";
import { ArrowLeft, Compass, MapPinOff } from "lucide-react";

export default function NotFound() {
  return (
    <div className="page not-found">
      <span className="not-found-code">404</span>
      <span className="not-found-icon">
        <MapPinOff size={28} />
      </span>
      <h1>Cette route ne mène nulle part</h1>
      <p>
        La page demandée n&apos;existe pas ou a été déplacée. Revenez au tableau de bord pour
        reprendre votre trajet.
      </p>
      <div className="not-found-actions">
        <Link to="/" className="btn btn-primary">
          <ArrowLeft size={16} /> Retour au tableau de bord
        </Link>
        <Link to="/carte" className="btn btn-ghost">
          <Compass size={16} /> Ouvrir la carte
        </Link>
      </div>
    </div>
  );
}
