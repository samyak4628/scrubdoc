// Verhoeff Dihedral D5 multiplication table
const VERHOEFF_D: number[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

// Verhoeff permutation table
const VERHOEFF_P: number[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

// Verhoeff inverse table
const VERHOEFF_INV: number[] = [0, 4, 3, 2, 1, 5, 6, 7, 8, 9];

/**
 * Generates a Verhoeff check digit for an 11-digit numeric string.
 */
export function computeVerhoeffCheckDigit(numWithoutCheck: string): number {
  const digits = numWithoutCheck.replace(/\D/g, '');
  let c = 0;
  const reversed = digits.split('').reverse().map(Number);
  for (let i = 0; i < reversed.length; i++) {
    c = VERHOEFF_D[c][VERHOEFF_P[(i + 1) % 8][reversed[i]]];
  }
  return VERHOEFF_INV[c];
}

/**
 * Validates a 12-digit Aadhaar number using the official Verhoeff checksum.
 */
export function validateVerhoeff(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 12) return false;
  // Aadhaar numbers never start with 0 or 1
  if (!/^[2-9]/.test(digits)) return false;
  // Reject repeated identical digits
  if (/^(\d)\1{11}$/.test(digits)) return false;

  let c = 0;
  const reversed = digits.split('').reverse().map(Number);
  for (let i = 0; i < reversed.length; i++) {
    c = VERHOEFF_D[c][VERHOEFF_P[i % 8][reversed[i]]];
  }
  return c === 0;
}

/**
 * Validates payment card numbers (13-19 digits) using the Luhn Mod-10 algorithm.
 */
export function validateLuhn(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  if (/^(\d)\1+$/.test(digits)) return false;

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i], 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

/**
 * Validates Indian Permanent Account Number (PAN).
 * 4th character denotes entity type: P, C, H, A, B, G, J, L, F, T.
 */
export function validatePAN(raw: string): boolean {
  const normalized = raw.trim().toUpperCase();
  if (normalized.length !== 10) return false;
  if (!/^[A-Z]{3}[PCHABGJLFT][A-Z][0-9]{4}[A-Z]$/.test(normalized)) {
    return false;
  }
  return true;
}

/**
 * Validates Indian mobile phone numbers (+91, 91, 0, or 10 digits starting with 6-9).
 */
export function validateIndianPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) {
    return /^[6-9]\d{9}$/.test(digits);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return /^0[6-9]\d{9}$/.test(digits);
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return /^91[6-9]\d{9}$/.test(digits);
  }
  return false;
}

/**
 * Normalizes an Indian phone number to its canonical 10-digit mobile core for consistent pseudonymization.
 */
export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

/**
 * Strict IPv4 validation (each octet 0-255, no leading zeros unless '0').
 */
export function validateIPv4(ip: string): boolean {
  if (ip.length < 7 || ip.length > 15) return false;
  const parts = ip.split('.');
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false;
    if (part.length > 1 && part.startsWith('0')) return false;
    const num = Number(part);
    return num >= 0 && num <= 255;
  });
}

/**
 * Strict IPv6 validation (supports full, compressed ::, loopback ::1, and IPv4-mapped forms).
 */
export function validateIPv6(ip: string): boolean {
  if (ip.length < 2 || ip.length > 45) return false;
  if (!ip.includes(':')) return false;
  if (/[^0-9a-fA-F:.]/.test(ip)) return false;

  // At most one '::' compression marker
  const doubleColonParts = ip.split('::');
  if (doubleColonParts.length > 2) return false;

  const hasCompression = doubleColonParts.length === 2;
  const leftGroups = doubleColonParts[0] ? doubleColonParts[0].split(':') : [];
  const rightGroups = hasCompression && doubleColonParts[1] ? doubleColonParts[1].split(':') : [];

  // Handle optional trailing IPv4 embedded address
  let ipv4Count = 0;
  if (rightGroups.length > 0 && rightGroups[rightGroups.length - 1].includes('.')) {
    const last = rightGroups.pop()!;
    if (!validateIPv4(last)) return false;
    ipv4Count = 2; // IPv4 takes 2 hextets (32 bits)
  } else if (!hasCompression && leftGroups.length > 0 && leftGroups[leftGroups.length - 1].includes('.')) {
    const last = leftGroups.pop()!;
    if (!validateIPv4(last)) return false;
    ipv4Count = 2;
  }

  const allHexGroups = [...leftGroups, ...rightGroups];
  if (allHexGroups.some((g) => !/^[0-9a-fA-F]{1,4}$/.test(g))) {
    return false;
  }

  const totalHextets = allHexGroups.length + ipv4Count;
  if (hasCompression) {
    return totalHextets < 8;
  }
  return totalHextets === 8;
}
