import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";

const TONES = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
  warning: AlertCircle
};

export default function Toast() {
  const { toast, dismissToast } = useApp();
  if (!toast) return null;

  const Icon = TONES[toast.tone] || Info;

  return (
    <div className={`toast toast-${toast.tone}`} role="status" aria-live="polite">
      <span className="toast-icon">
        <Icon size={18} />
      </span>
      <span className="toast-message">{toast.message}</span>
      <button type="button" className="toast-close" onClick={dismissToast} aria-label="Fermer">
        <X size={15} />
      </button>
    </div>
  );
}
