import { Link } from 'react-router-dom';
import { PermissionHelp, PermissionHelpAll } from '../components/PermissionHelp';
import { PageHeader } from '../components/ui';
import { LIMITS } from '../limits';
import { detectOS, OS_NAME } from '../platform';

// Nielsen #10: help that is easy to search, about the person's task, with concrete steps.
export function Help() {
  const os = OS_NAME[detectOS()];
  return (
    <>
      <PageHeader title="Help" subtitle="Answers to common questions. Still stuck? Email HR at hr@dexa.test." />
      <div className="help-layout">
      <div className="help">
        <details className="card" id="clock-in" open>
          <summary>How do I clock in and out?</summary>
          <div className="answer">
            <ol>
              <li>Open <Link to="/live-attendance">Live Attendance</Link>. Wait until it shows where you are (for example "At home: Work From Home").</li>
              <li>Tap <b>Clock In</b>, take a selfie (or upload a photo if your camera does not work), add a note if you like, and submit.</li>
              <li>At the end of the day, do the same with <b>Clock Out</b>. Clocking out ends your attendance for that day.</li>
            </ol>
            <p>The server records the time, so the clock on your device does not matter. Clocking in after the shift start ({'09:00'} WIB) counts as Late.</p>
          </div>
        </details>

        <details className="card" id="location">
          <summary>What do WFH, WFO, Outside and Unverified mean?</summary>
          <div className="answer">
            <p>When you clock in or out, your device's position is compared with your home area (set by HR) and the offices.</p>
            <table>
              <thead><tr><th>Label</th><th>Meaning</th></tr></thead>
              <tbody>
                <tr><td>WFH</td><td>Within your home radius (usually {LIMITS.homeRadiusM.default} m), allowing for your GPS accuracy.</td></tr>
                <tr><td>WFO</td><td>Within an office radius (Dexa Group HQ, Bintaro: 150 m).</td></tr>
                <tr><td>Outside</td><td>Neither. You can still clock in; HR sees how far you were from the nearest place.</td></tr>
                <tr><td>Unverified</td><td>Your position was less precise than ±200 m, so it cannot tell. Turn on precise location or Wi-Fi.</td></tr>
              </tbody>
            </table>
            <p>Is your home area wrong? Ask HR to update it in the Employee Directory.</p>
          </div>
        </details>

        <details className="card" id="location-problems">
          <summary>My location does not work</summary>
          <div className="answer">
            <p>Two switches must be on: the browser's permission for this site, and the location setting of your device. On your device ({os}):</p>
            <PermissionHelp kind="location" />
            <p>Laptops without GPS find their position through Wi-Fi; with Wi-Fi off they may only be accurate to a few kilometres (Unverified).</p>
            <details><summary>Other devices</summary><PermissionHelpAll kind="location" /></details>
          </div>
        </details>

        <details className="card" id="camera">
          <summary>My camera does not work</summary>
          <div className="answer">
            <PermissionHelp kind="camera" />
            <p>Close other apps that use the camera (video calls). You can always use <b>Upload photo</b> instead.</p>
            <details><summary>Other devices</summary><PermissionHelpAll kind="camera" /></details>
          </div>
        </details>

        <details className="card" id="privacy">
          <summary>What does Dexa HR store about me, and who sees it?</summary>
          <div className="answer">
            <table>
              <thead><tr><th>Data</th><th>Who sees it in the app</th><th>Notes</th></tr></thead>
              <tbody>
                <tr><td>Clock-in and clock-out times, notes</td><td>You and HR</td><td>Times come from the server.</td></tr>
                <tr><td>Selfies</td><td>You and HR</td><td>Never public; loaded only with your sign-in.</td></tr>
                <tr><td>Position when you clock in or out</td><td>Nobody sees the coordinates</td><td>Stored rounded to about 11 m. You and HR see only WFH/WFO/Outside and the distance.</td></tr>
                <tr><td>Home area</td><td>HR (coordinates); you (area name)</td><td>Demo areas are neighbourhood centres, not addresses.</td></tr>
                <tr><td>Password</td><td>Nobody</td><td>Stored only as a bcrypt hash.</td></tr>
              </tbody>
            </table>
            <p>This is personal data under Indonesia's Personal Data Protection Law (UU No. 27/2022). It is used only to record attendance.</p>
          </div>
        </details>

        <details className="card" id="mistake">
          <summary>I clocked in by mistake, or with the wrong photo</summary>
          <div className="answer"><p>Attendance cannot be edited in the app, so the record stays trustworthy. Email HR at hr@dexa.test with the date and what happened.</p></div>
        </details>

        <details className="card" id="slow">
          <summary>Why does the app sometimes take a minute to respond?</summary>
          <div className="answer"><p>The demo server sleeps after 15 quiet minutes and takes up to a minute to wake. You will see "Waking up the server"; your request is retried on its own. Clock-ins are never sent twice.</p></div>
        </details>

        <details className="card" id="install">
          <summary>Install Dexa HR on your phone or computer</summary>
          <div className="answer">
            <ul>
              <li><b>iPhone/iPad (Safari):</b> Share, then Add to Home Screen.</li>
              <li><b>Android (Chrome):</b> menu (three dots), then Install app.</li>
              <li><b>Windows, macOS, Linux, ChromeOS (Chrome or Edge):</b> the install icon at the right of the address bar.</li>
            </ul>
          </div>
        </details>

        <details className="card" id="shortcuts">
          <summary>Keyboard shortcuts</summary>
          <div className="answer">
            <ul>
              <li><kbd className="kbd">/</kbd> jump to the search box (Employee Directory, Attendance Monitoring)</li>
              <li><kbd className="kbd">Space</kbd> take the photo when the camera is open (desktop)</li>
              <li><kbd className="kbd">Esc</kbd> close a dialog (unsaved changes are confirmed first)</li>
              <li><kbd className="kbd">Enter</kbd> submit a form</li>
            </ul>
          </div>
        </details>
      </div>
      <aside className="help-aside card card-pad" aria-label="Attendance policy and contact">
        <h2 className="card-title">Quick reference</h2>
        <div className="today-rows">
          <div className="today-row"><span>Working hours</span><b className="num">09:00 – 18:00 WIB</b></div>
          <div className="today-row"><span>Office HQ</span><b>Bintaro (150 m)</b></div>
          <div className="today-row"><span>Default home radius</span><b className="num">{LIMITS.homeRadiusM.default} m</b></div>
          <div className="today-row"><span>HR support</span><a href="mailto:hr@dexa.test">hr@dexa.test</a></div>
        </div>
        <Link to="/live-attendance" className="btn btn-primary btn-block">Go to Live Attendance</Link>
      </aside>
      </div>
    </>
  );
}
