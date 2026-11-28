import { STATUS_META } from "../data/constants.js";

export default function StatusBadge({ status, dot = true, className = "" }) {
  const meta = STATUS_META[status] || STATUS_META.Disponible;
  return (
    <span className={`status-badge status-${meta.tone} ${className}`.trim()}>
      {dot ? <span className="status-dot" aria-hidden="true" /> : null}
      {meta.label}
    </span>
  );
}
