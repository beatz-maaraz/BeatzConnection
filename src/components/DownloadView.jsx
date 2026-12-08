import { useEffect, useRef } from 'react';
import { DOWNLOAD_LINKS, RELEASES } from '../constants';

export default function DownloadView() {
  const containerRef = useRef(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const cards = root.querySelectorAll('.card');
    const handlePointerMove = (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
      e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
    };

    cards.forEach((card) => {
      card.addEventListener('pointermove', handlePointerMove, { passive: true });
    });

    return () => {
      cards.forEach((card) => {
        card.removeEventListener('pointermove', handlePointerMove);
      });
    };
  }, []);

  return (
    <main className="page" id="download" ref={containerRef}>
      <div className="changelog-head">
        <span className="tag">Downloads &amp; What&apos;s New</span>
        <h1>Download BeatzConnect</h1>
        <p>
          Select your operating system below to download the latest installers and review the What&apos;s New release notes.
        </p>
      </div>

      {/* Organized by Operating System: Download Links + What's New Together */}
      <div className="g2 changelog-grid">
        {/* Windows OS */}
        <article className="card release-card">
          <div className="release-header">
            <span className="tag">Windows 10 &amp; 11</span>
            <span className="version-badge">{RELEASES.windows.version}</span>
          </div>
          <h2>Windows Desktop Suite</h2>
          <p className="release-file">
            <code>{RELEASES.windows.fileName}</code> · {RELEASES.windows.version} · {RELEASES.windows.size}
          </p>
          <a
            className="btn lw"
            href={DOWNLOAD_LINKS.windows}
            target="_blank"
            rel="noopener noreferrer"
          >
            Download for Windows ({RELEASES.windows.version})
          </a>
          <div className="release-notes-sub">
            <b>What&apos;s New in {RELEASES.windows.version}</b>
            <ul className="f">
              <li>
                <span>Added native 32×32 app icon extraction and fast delta icon caching for the Task Manager.</span>
              </li>
              <li>
                <span>Added automatic desktop wallpaper sync on connect.</span>
              </li>
              <li>
                <span>Improved session persistence and automatic reconnection recovery.</span>
              </li>
              <li>
                <span>Added real-time sync for Windows Lock/Unlock state, master volume/mute changes, and Now Playing media info.</span>
              </li>
            </ul>
          </div>
        </article>

        {/* Android OS */}
        <article className="card release-card">
          <div className="release-header">
            <span className="tag">Android</span>
            <span className="version-badge">{RELEASES.android.version}</span>
          </div>
          <h2>Android Mobile App</h2>
          <p className="release-file">
            <code>{RELEASES.android.fileName}</code> · {RELEASES.android.version} · {RELEASES.android.size}
          </p>
          <a
            className="btn la"
            href={DOWNLOAD_LINKS.android}
            target="_blank"
            rel="noopener noreferrer"
          >
            Download for Android ({RELEASES.android.version})
          </a>
          <div className="release-notes-sub">
            <b>What&apos;s New in {RELEASES.android.version}</b>
            <ul className="f">
              <li>
                <span>Restored and cached crisp app icons across the Task Manager with full CPU/RAM stats, filters, search, and process controls.</span>
              </li>
              <li>
                <span>Added an instant live pointer speed drawer directly inside the touchpad with smoother swipe acceleration.</span>
              </li>
              <li>
                <span>Redesigned dashboard with floating pill navigation, live PC wallpaper monitor card, and quick Power menu.</span>
              </li>
            </ul>
          </div>
        </article>
      </div>

      <h2>Set up in four steps</h2>
      <ol>
        <li>
          <b>Install the PC app.</b> Run <code>{RELEASES.windows.fileName}</code> and finish the wizard. BeatzConnect opens its dashboard and keeps running in the system tray.
        </li>
        <li>
          <b>Install the phone app.</b> Open <code>{RELEASES.android.fileName}</code> and allow installs from your browser or file manager if prompted.
        </li>
        <li>
          <b>Pair.</b> The PC shows a 6‑digit code and a QR code. Type or scan it on your phone for persistent pairing.
        </li>
        <li>
          <b>Control.</b> Drag on the touchpad, monitor live Task Manager processes, control master audio, or unlock your PC with Fingerprint / Face ID.
        </li>
      </ol>

      <h2>Technical Specifications</h2>
      <dl className="facts">
        <dt>Windows PC Installer</dt>
        <dd>{RELEASES.windows.fileName} ({RELEASES.windows.version} · {RELEASES.windows.size})</dd>
        <dt>Android Mobile App</dt>
        <dd>{RELEASES.android.fileName} ({RELEASES.android.version} · {RELEASES.android.size})</dd>
        <dt>Install location</dt>
        <dd>C:\Program Files\Beatz Connect</dd>
        <dt>Start with Windows</dt>
        <dd>Added for your account only. Starts minimized in the system tray.</dd>
        <dt>Same Wi‑Fi</dt>
        <dd>Direct local network connection with auto-discovery and instant QR pairing.</dd>
        <dt>Other networks</dt>
        <dd>Persistent Cloud Relay over TLS on port 443 with automatic reconnection recovery.</dd>
        <dt>Pointer speed</dt>
        <dd>Adjustable from 0.5× to 5.0× with dynamic swipe acceleration and instant speed drawer.</dd>
        <dt>Biometric Unlock</dt>
        <dd>Unlock your Windows lock screen securely using Fingerprint or Face ID.</dd>
        <dt>Master Audio</dt>
        <dd>0%–100% bidirectional volume &amp; mute sync, plus physical volume button steps (2%, 5%, or 10%).</dd>
        <dt>Remote Power</dt>
        <dd>One-tap Lock, Sleep, Restart, and Shutdown actions with optional safety confirmation.</dd>
      </dl>

      <h2>Questions</h2>
      <details>
        <summary>Windows asked about the firewall. What should I do?</summary>
        <p>
          Allow BeatzConnect on private networks. This lets your phone reach your PC on the same Wi‑Fi.
        </p>
      </details>
      <details>
        <summary>My phone can’t find my PC.</summary>
        <p>
          Check that the PC app is running in the tray and the code matches. If your phone is on mobile data or a different Wi‑Fi, use the Cloud Relay mode instead of local Wi‑Fi.
        </p>
      </details>
      <details>
        <summary>Does my movement go through the cloud?</summary>
        <p>
          Only on different networks. Then your movements pass through the Cloud Relay to reach your PC. On the same Wi‑Fi they go directly.
        </p>
      </details>
      <details>
        <summary>How do I remove it?</summary>
        <p>Uninstall it like any app from Windows Settings, in Apps.</p>
      </details>
    </main>
  );
}
