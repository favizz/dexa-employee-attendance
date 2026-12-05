// Which OS and browser the person is on, so help text can name the right settings screens.
export type OS = 'macos' | 'windows' | 'linux' | 'chromeos' | 'android' | 'ios' | 'other';
export type Browser = 'chrome' | 'edge' | 'firefox' | 'safari' | 'other';

export function detectOS(ua = navigator.userAgent, platform = (navigator as any).userAgentData?.platform ?? navigator.platform ?? ''): OS {
  const s = `${platform} ${ua}`.toLowerCase();
  if (/iphone|ipad|ipod/.test(s) || (s.includes('mac') && navigator.maxTouchPoints > 1)) return 'ios'; // iPadOS reports "Mac"
  if (s.includes('android')) return 'android';
  if (s.includes('cros') || s.includes('chrome os')) return 'chromeos';
  if (s.includes('win')) return 'windows';
  if (s.includes('mac')) return 'macos';
  if (s.includes('linux') || s.includes('x11')) return 'linux';
  return 'other';
}

export function detectBrowser(ua = navigator.userAgent): Browser {
  if (/edg\//i.test(ua)) return 'edge';
  if (/firefox|fxios/i.test(ua)) return 'firefox';
  if (/chrome|crios|chromium/i.test(ua)) return 'chrome';
  if (/safari/i.test(ua)) return 'safari';
  return 'other';
}

export const OS_NAME: Record<OS, string> = {
  macos: 'macOS', windows: 'Windows', linux: 'Linux', chromeos: 'ChromeOS', android: 'Android', ios: 'iPhone/iPad', other: 'your device',
};
