export default function EmptyState({ icon, title, description, action, className = "" }) {
  return (
    <div className={`empty-state ${className}`.trim()}>
      {icon ? <span className="empty-icon" aria-hidden="true">{icon}</span> : null}
      <h3>{title}</h3>
      {description ? <p>{description}</p> : null}
      {action}
    </div>
  );
}
