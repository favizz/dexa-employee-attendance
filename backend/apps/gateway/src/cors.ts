// CORS_ORIGIN is a comma-separated list of allowed browser origins. An entry may contain one or more "*"
// wildcards for a single DNS label part, e.g. https://dexa-employee-attendance-*.vercel.app for Vercel previews.
export function originMatcher(setting: string | undefined): (origin: string | undefined) => boolean {
  const patterns = (setting ?? '').split(',').map((s) => s.trim()).filter(Boolean).map((entry) => {
    const escaped = entry.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[a-z0-9-]+');
    return new RegExp(`^${escaped}$`, 'i');
  });
  // No Origin header (curl, server-to-server, same-origin GETs): CORS does not apply.
  return (origin) => !origin || patterns.some((p) => p.test(origin));
}
