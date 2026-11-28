export default function Toggle({ checked, onChange, label, description, id }) {
  return (
    <label className="toggle-row" htmlFor={id}>
      <span>
        <span className="toggle-label">{label}</span>
        {description ? <span className="toggle-description">{description}</span> : null}
      </span>
      <span className={`toggle ${checked ? "is-on" : ""}`.trim()}>
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="toggle-thumb" aria-hidden="true" />
      </span>
    </label>
  );
}
