const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghjkmnpqrstuvwxyz";
const DIGITS = "23456789";
const ALL = UPPER + LOWER + DIGITS + "!@#$%";

export function generateTemporaryPassword(length = 14): string {
  const chars: string[] = [
    UPPER[Math.floor(Math.random() * UPPER.length)]!,
    LOWER[Math.floor(Math.random() * LOWER.length)]!,
    DIGITS[Math.floor(Math.random() * DIGITS.length)]!,
    "!@"[Math.floor(Math.random() * 2)]!,
  ];
  for (let i = chars.length; i < length; i++) {
    chars.push(ALL[Math.floor(Math.random() * ALL.length)]!);
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join("");
}

export function placeholderEmailForUsername(username: string): string {
  const normalized = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "_");
  return `${normalized}@users.invalid`;
}