export function normalizeUsername(username: string) {
  return username.trim().toLowerCase();
}

export function placeholderEmail(username: string) {
  return `${normalizeUsername(username)}@users.invalid`;
}
