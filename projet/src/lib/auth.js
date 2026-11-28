const PEPPER = "evt:";

export async function hashPassword(password) {
  const value = `${PEPPER}${String(password ?? "")}`;
  if (globalThis.crypto?.subtle) {
    const bytes = new TextEncoder().encode(value);
    const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
    return [...new Uint8Array(digest)]
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }
  // Repli très simple si Web Crypto n'est pas disponible (contexte non sécurisé).
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }
  return `fallback_${Math.abs(hash).toString(16)}`;
}

export async function verifyPassword(user, password) {
  if (!user) return false;
  if (user.passwordHash) {
    return (await hashPassword(password)) === user.passwordHash;
  }
  // Compatibilité avec les comptes créés par l'ancienne version.
  return typeof user.password === "string" && user.password === password;
}

export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(String(value).trim());
}

export function passwordScore(value) {
  const password = String(value || "");
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.min(4, score);
}
