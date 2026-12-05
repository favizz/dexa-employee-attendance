import { detectBrowser, detectOS, OS, OS_NAME, Browser } from '../platform';

type Kind = 'camera' | 'location';

// Two switches must be on: the site permission in the browser, and the device setting in the OS.
const browserStep = (b: Browser, kind: Kind) => {
  const what = kind === 'camera' ? 'Camera' : 'Location';
  switch (b) {
    case 'chrome': case 'edge':
      return `Click the icon to the left of the address bar, set ${what} to Allow, then reload the page.`;
    case 'firefox':
      return `Click the ${kind === 'camera' ? 'camera' : 'location'} icon in the address bar, remove the block ("Blocked temporarily" or "Blocked"), then reload.`;
    case 'safari':
      return `Open Safari > Settings for This Website (or aA > Website Settings on iPhone) and set ${what} to Allow.`;
    default:
      return `Open this site's settings in your browser and allow ${what.toLowerCase()} access, then reload.`;
  }
};

const osStep = (os: OS, kind: Kind) => {
  const cam = kind === 'camera';
  switch (os) {
    case 'macos':
      return cam ? 'System Settings > Privacy & Security > Camera: turn on your browser.'
        : 'System Settings > Privacy & Security > Location Services: turn it on, and turn on your browser in the list.';
    case 'windows':
      return cam ? 'Settings > Privacy & security > Camera: turn on "Camera access" and "Let desktop apps access your camera".'
        : 'Settings > Privacy & security > Location: turn on "Location services" and "Let desktop apps access your location".';
    case 'linux':
      return cam ? 'Check that no other app (video call, OBS) is using the webcam. In Flatpak or Snap browsers, allow camera access for the app.'
        : 'Turn on location services in your desktop settings (GNOME: Settings > Privacy > Location Services). Without Wi-Fi, laptops may only get a rough position.';
    case 'chromeos':
      return cam ? 'Settings > Privacy and security > Camera: allow access.' : 'Settings > Privacy and security > Location access: turn it on.';
    case 'android':
      return cam ? 'Settings > Apps > your browser > Permissions > Camera: Allow.'
        : 'Turn on Location in quick settings, and set Settings > Apps > your browser > Permissions > Location to "Allow only while using the app" with "Use precise location" on.';
    case 'ios':
      return cam ? 'Settings > Safari (or Chrome) > Camera: Allow.'
        : 'Settings > Privacy & Security > Location Services: on; then Safari Websites (or Chrome): "While Using the App" with Precise Location on.';
    default:
      return `Allow ${cam ? 'camera' : 'location'} access for your browser in the device settings.`;
  }
};

/** Step-by-step fix for a blocked camera or location, for the person's own OS and browser. */
export function PermissionHelp({ kind, os = detectOS(), browser = detectBrowser() }: { kind: Kind; os?: OS; browser?: Browser }) {
  return (
    <ol className="help-steps">
      <li><b>In the browser:</b> {browserStep(browser, kind)}</li>
      <li><b>On {OS_NAME[os]}:</b> {osStep(os, kind)}</li>
    </ol>
  );
}

/** Every OS, for the help page: people often help a colleague on another device. */
export function PermissionHelpAll({ kind }: { kind: Kind }) {
  const all: OS[] = ['macos', 'windows', 'linux', 'chromeos', 'android', 'ios'];
  return (
    <table>
      <thead><tr><th>Device</th><th>Setting to turn on</th></tr></thead>
      <tbody>{all.map((os) => <tr key={os}><td>{OS_NAME[os]}</td><td>{osStep(os, kind)}</td></tr>)}</tbody>
    </table>
  );
}
