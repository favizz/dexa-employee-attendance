// Input limits shared by the API (gateway DTOs) and the web forms.
// web/src/limits.ts is an exact copy of backend/libs/common/src/limits.ts; CI fails if they differ.
// Every number has a source; DOCUMENTATION.md section 6 lists them.
export const LIMITS = {
  // Permendagri No. 73/2022 on names in population documents: at most 60 characters including spaces.
  // At least 2 characters (single-word names such as "Sukarno" stay valid).
  fullName: { min: 2, max: 60 },
  // RFC 5321 4.5.3.1: a forward path is at most 256 octets including the angle brackets, so 254 for the address;
  // the local part (before @) is at most 64 octets.
  email: { max: 254, localMax: 64 },
  // ITU-T E.164: at most 15 digits including the country code. The shortest Indonesian numbers have 9 digits
  // (a 4-digit area code like 0xxx plus a 5-digit subscriber number); Jakarta landlines have 10, mobiles 10-13.
  // Spaces and dashes are allowed for readability, so the text may be up to 20 characters.
  phone: { minDigits: 9, maxDigits: 15, maxLength: 20 },
  jobPosition: { min: 2, max: 100 },
  // NIST SP 800-63B 5.1.1.2: at least 8 characters; allow at least 64. bcrypt only reads the first 72 bytes,
  // so a password must also fit in 72 UTF-8 bytes (an emoji takes 4).
  password: { min: 8, max: 64, maxBytes: 72 },
  note: { max: 255 },
  search: { max: 100 },
  photoBytes: 5 * 1024 * 1024,
  // Dexa Medica, the group's first company, was founded in 1969. Offers are rarely signed more than
  // 90 days before the start date, so later join dates are almost certainly typos.
  joinDate: { min: '1969-01-01', maxDaysAhead: 90 },
  // Home locations must be in Indonesia: the country spans roughly 6.1° N to 11.1° S and 94.9° E to 141.1° E.
  latitude: { min: -11.5, max: 6.5 },
  longitude: { min: 94.5, max: 141.5 },
  // How close counts as "at home": typical phone GPS accuracy indoors is 10-50 m; 100 m covers a house and
  // its street without reaching the next neighbourhood. HR can set 50-500 m per employee.
  homeRadiusM: { min: 50, max: 500, default: 100 },
} as const;

export const PATTERNS = {
  // Letters in any language, spaces, dots, apostrophes and hyphens: "Siti Nur'aini", "A. Pratama", "Jean-Luc".
  name: /^\p{L}[\p{L}\p{M} .'-]*$/u,
  // Starts with 0 (national) or + (international), then digits with optional spaces or dashes, ending in a digit.
  phone: /^(\+|0)[0-9][0-9 -]*[0-9]$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
};

export const phoneDigits = (phone: string): number => (phone.match(/[0-9]/g) ?? []).length;
export const utf8Bytes = (s: string): number => new TextEncoder().encode(s).length;

/** Latest allowed join date (YYYY-MM-DD). */
export const maxJoinDate = (today = new Date()): string => {
  const d = new Date(today);
  d.setUTCDate(d.getUTCDate() + LIMITS.joinDate.maxDaysAhead);
  return d.toISOString().slice(0, 10);
};
