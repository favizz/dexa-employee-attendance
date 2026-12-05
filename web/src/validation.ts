import { LIMITS, maxJoinDate, PATTERNS, phoneDigits, utf8Bytes } from './limits';

// Form checks that mirror the API's DTO rules, so people see the problem before they submit.
export interface EmployeeFormValues {
  fullName: string; email: string; phone: string; departmentId: string; jobPosition: string; joinDate: string; password: string;
  homeLabel: string; homeLatitude: string; homeLongitude: string; homeRadiusM: string;
}
export type FormErrors = Partial<Record<keyof EmployeeFormValues, string>>;

const L = LIMITS;
const len = (s: string) => [...s].length; // count characters, not UTF-16 units

export function validateEmployee(f: EmployeeFormValues, { editing }: { editing: boolean }, today = new Date()): FormErrors {
  const e: FormErrors = {};
  const name = f.fullName.trim();
  if (len(name) < L.fullName.min) e.fullName = `Enter at least ${L.fullName.min} characters`;
  else if (len(name) > L.fullName.max) e.fullName = `Use at most ${L.fullName.max} characters`;
  else if (!PATTERNS.name.test(name)) e.fullName = "Use letters, spaces, dots, apostrophes and hyphens only";

  const email = f.email.trim();
  if (!email) e.email = 'Enter the email';
  else if (len(email) > L.email.max) e.email = `Use at most ${L.email.max} characters`;
  else if (!PATTERNS.email.test(email)) e.email = 'Enter a valid email, like name@company.com';
  else if (email.split('@')[0].length > L.email.localMax) e.email = `The part before @ can be at most ${L.email.localMax} characters`;

  const phone = f.phone.trim();
  if (phone) {
    const digits = phoneDigits(phone);
    if (!PATTERNS.phone.test(phone)) e.phone = 'Start with 0 or +, then digits, spaces or dashes';
    else if (digits < L.phone.minDigits) e.phone = `Too short: ${digits} digits, at least ${L.phone.minDigits}`;
    else if (digits > L.phone.maxDigits) e.phone = `Too long: ${digits} digits, at most ${L.phone.maxDigits}`;
    else if (len(phone) > L.phone.maxLength) e.phone = `Use fewer spaces or dashes (at most ${L.phone.maxLength} characters)`;
  }

  if (!f.departmentId) e.departmentId = 'Choose a department';

  const position = f.jobPosition.trim();
  if (len(position) < L.jobPosition.min) e.jobPosition = `Enter at least ${L.jobPosition.min} characters`;
  else if (len(position) > L.jobPosition.max) e.jobPosition = `Use at most ${L.jobPosition.max} characters`;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.joinDate)) e.joinDate = 'Choose the join date';
  else if (f.joinDate < L.joinDate.min) e.joinDate = `Must be on or after ${L.joinDate.min}`;
  else if (f.joinDate > maxJoinDate(today)) e.joinDate = `Must be within ${L.joinDate.maxDaysAhead} days from today`;

  if (!editing || f.password) {
    if (len(f.password) < L.password.min) e.password = `At least ${L.password.min} characters`;
    else if (len(f.password) > L.password.max) e.password = `At most ${L.password.max} characters`;
    else if (utf8Bytes(f.password) > L.password.maxBytes) e.password = 'Too many emoji or special symbols; use fewer';
  }
  const label = f.homeLabel.trim();
  if (len(label) < 2) e.homeLabel = 'Choose the home area';
  else if (len(label) > 100) e.homeLabel = 'Use at most 100 characters';
  const lat = Number(f.homeLatitude);
  const lng = Number(f.homeLongitude);
  if (f.homeLatitude.trim() === '' || !Number.isFinite(lat)) e.homeLatitude = 'Enter a latitude, like -6.2345';
  else if (lat < L.latitude.min || lat > L.latitude.max) e.homeLatitude = `Must be in Indonesia (${L.latitude.min} to ${L.latitude.max})`;
  if (f.homeLongitude.trim() === '' || !Number.isFinite(lng)) e.homeLongitude = 'Enter a longitude, like 106.8456';
  else if (lng < L.longitude.min || lng > L.longitude.max) e.homeLongitude = `Must be in Indonesia (${L.longitude.min} to ${L.longitude.max})`;
  const r = Number(f.homeRadiusM);
  if (!Number.isInteger(r) || r < L.homeRadiusM.min || r > L.homeRadiusM.max) e.homeRadiusM = `Between ${L.homeRadiusM.min} and ${L.homeRadiusM.max} m`;
  return e;
}
