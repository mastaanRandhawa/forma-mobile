/** Input checks shared by forms. Each returns a message to show, or null. */

/** Parses "72,5" and "72.5"; NaN for anything that isn't wholly a number. */
export function toNumber(text: string): number {
  const t = text.trim().replace(",", ".");
  return t === "" ? Number.NaN : Number(t);
}

/** Empty is not an error here — the submit button covers "required". */
export function rangeError(text: string, min: number, max: number, unit = ""): string | null {
  if (!text.trim()) return null;
  const n = toNumber(text);
  if (!Number.isFinite(n)) return "Enter a number.";
  return n < min || n > max ? `Enter between ${min} and ${max}${unit ? ` ${unit}` : ""}.` : null;
}

export function emailError(text: string): string | null {
  const t = text.trim();
  return !t || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t) ? null : "That doesn't look like an email address.";
}

export function urlError(text: string): string | null {
  const t = text.trim();
  return !t || /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(t) ? null : "Use a full link that starts with https://";
}
