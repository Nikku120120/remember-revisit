export type PhoneResult =
  | { ok: true; phone: string }
  | { ok: false; error: string };

export function normalizeIndianPhone(input: string): PhoneResult {
  let digits = input.trim().replace(/[\s\-().]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.startsWith("91") && digits.length === 12) digits = digits.slice(2);
  if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);
  if (!/^[0-9]{10}$/.test(digits)) {
    return { ok: false, error: "Enter a 10-digit phone number." };
  }
  return { ok: true, phone: digits };
}
