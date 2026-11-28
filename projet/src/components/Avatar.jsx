import { initials } from "../lib/format.js";

const SIZES = {
  xs: "avatar-xs",
  sm: "avatar-sm",
  md: "avatar-md",
  lg: "avatar-lg",
  xl: "avatar-xl"
};

export default function Avatar({ name, color = "emerald", size = "md", className = "" }) {
  return (
    <span
      className={`avatar ${SIZES[size] || SIZES.md} avatar-${color} ${className}`.trim()}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
