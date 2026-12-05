/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API origin, e.g. https://dexa-employee-attendance.onrender.com. Unset: same origin. */
  readonly VITE_API_URL?: string;
  /** 'false' hides the demo accounts on the sign-in page. */
  readonly VITE_SHOW_DEMO_ACCOUNTS?: string;
}
