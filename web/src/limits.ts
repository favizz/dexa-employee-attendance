// Input limits shared by the API (gateway DTOs) and the web forms.
// web/src/limits.ts is an exact copy of backend/libs/common/src/limits.ts; CI fails if they differ.
export const LIMITS = {
  fullName: { min: 2, max: 120 },
  email: { max: 150 },
  phone: { min: 6, max: 20 },
  jobPosition: { min: 2, max: 100 },
  password: { min: 8, max: 72 }, // bcrypt only uses the first 72 bytes
  note: { max: 255 },
  search: { max: 100 },
  photoBytes: 5 * 1024 * 1024,
  joinDate: { min: '1990-01-01', maxYearsAhead: 1 },
} as const;

export const PATTERNS = {
  // Letters in any language, spaces, dots, apostrophes and hyphens: "Siti Nur'aini", "A. Pratama", "Jean-Luc".
  name: /^\p{L}[\p{L}\p{M} .'-]*$/u,
  // Optional +, then digits with spaces or dashes, starting and ending with a digit: "0812-3456-789", "+62 812 3456".
  phone: /^\+?[0-9][0-9 -]*[0-9]$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
};

/** Latest allowed join date (YYYY-MM-DD): the same day next year. */
export const maxJoinDate = (today = new Date()): string => {
  const d = new Date(today);
  d.setFullYear(d.getFullYear() + LIMITS.joinDate.maxYearsAhead);
  return d.toISOString().slice(0, 10);
};
