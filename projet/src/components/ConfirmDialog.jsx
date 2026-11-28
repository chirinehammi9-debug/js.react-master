import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import Modal from "./Modal.jsx";

const TONES = {
  danger: { icon: AlertTriangle, className: "confirm-danger" },
  success: { icon: CheckCircle2, className: "confirm-success" },
  info: { icon: Info, className: "confirm-info" }
};

export default function ConfirmDialog() {
  const { confirmDialog, closeConfirm, runConfirm } = useApp();
  if (!confirmDialog) return null;

  const tone = TONES[confirmDialog.tone] || TONES.danger;
  const Icon = tone.icon;

  return (
    <Modal
      open
      onClose={closeConfirm}
      size="sm"
      title={confirmDialog.title || "Confirmer l'action"}
      description={confirmDialog.description}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={closeConfirm}>
            Annuler
          </button>
          <button
            type="button"
            className={`btn ${confirmDialog.tone === "danger" ? "btn-danger" : "btn-primary"}`}
            onClick={runConfirm}
          >
            {confirmDialog.confirmLabel || "Confirmer"}
          </button>
        </>
      }
    >
      <div className={`confirm-illustration ${tone.className}`}>
        <Icon size={24} />
      </div>
      <p className="confirm-message">{confirmDialog.message}</p>
    </Modal>
  );
}
