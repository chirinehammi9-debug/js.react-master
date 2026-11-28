export default function StatCard({ icon, label, value, hint, tone = "green", className = "" }) {
  return (
    <div className={`stat-card tone-${tone} ${className}`.trim()}>
      <div className="stat-top">
        <span className="stat-icon" aria-hidden="true">{icon}</span>
        <span className="stat-label">{label}</span>
      </div>
      <strong className="stat-value">{value}</strong>
      {hint ? <span className="stat-hint">{hint}</span> : null}
    </div>
  );
}
