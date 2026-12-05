import { LIMITS, maxJoinDate, PATTERNS } from './limits';

// Form checks that mirror the API's DTO rules, so people see the problem before they submit.
export interface EmployeeFormValues {
  fullName: string; email: string; phone: string; departmentId: string; jobPosition: string; joinDate: string; password: string;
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
  else if (!PATTERNS.email.test(email) || email.split('@')[0].length > 64) e.email = 'Enter a valid email';

  const phone = f.phone.trim();
  if (phone && (len(phone) < L.phone.min || len(phone) > L.phone.max)) e.phone = `Use ${L.phone.min}-${L.phone.max} characters`;
  else if (phone && !PATTERNS.phone.test(phone)) e.phone = 'Digits, spaces, dashes and a leading + only';

  if (!f.departmentId) e.departmentId = 'Choose a department';

  const position = f.jobPosition.trim();
  if (len(position) < L.jobPosition.min) e.jobPosition = `Enter at least ${L.jobPosition.min} characters`;
  else if (len(position) > L.jobPosition.max) e.jobPosition = `Use at most ${L.jobPosition.max} characters`;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.joinDate)) e.joinDate = 'Choose the join date';
  else if (f.joinDate < L.joinDate.min) e.joinDate = `Must be on or after ${L.joinDate.min}`;
  else if (f.joinDate > maxJoinDate(today)) e.joinDate = 'Must be within one year from today';

  if (!editing || f.password) {
    if (f.password.length < L.password.min) e.password = `At least ${L.password.min} characters`;
    else if (f.password.length > L.password.max) e.password = `At most ${L.password.max} characters`;
  }
  return e;
}
