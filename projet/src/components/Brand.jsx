import { Zap } from "lucide-react";

export default function Brand({ compact = false }) {
  return (
    <span className={`brand ${compact ? "brand-compact" : ""}`.trim()}>
      <span className="brand-mark" aria-hidden="true">
        <Zap size={compact ? 17 : 20} strokeWidth={2.4} />
      </span>
      <span className="brand-text">
        <strong>EV Tunisia</strong>
        {!compact ? <small>Réseau de recharge</small> : null}
      </span>
    </span>
  );
}
