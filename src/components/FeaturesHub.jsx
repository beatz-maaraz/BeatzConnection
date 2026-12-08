import { useState } from 'react';

const FEATURE_TABS = [
  { id: 'connectivity', label: 'Dual-Mode Connectivity' },
  { id: 'taskmgr', label: 'Task Manager' },
  { id: 'touchpad', label: 'Precision Touchpad' },
  { id: 'biometric', label: 'Biometric Unlock' },
];

const INITIAL_PROCESSES = [
  {
    id: 'code',
    name: 'Visual Studio Code',
    category: 'Foreground Apps',
    cpu: '4.2%',
    mem: '612 MB',
    color: '#22a6f2',
    glyph: '</>',
  },
  {
    id: 'chrome',
    name: 'Google Chrome',
    category: 'Foreground Apps',
    cpu: '6.8%',
    mem: '1,240 MB',
    color: '#ffb547',
    glyph: '◎',
  },
  {
    id: 'spotify',
    name: 'Spotify Desktop',
    category: 'Foreground Apps',
    cpu: '1.1%',
    mem: '284 MB',
    color: '#1ed760',
    glyph: '♫',
  },
  {
    id: 'beatz',
    name: 'BeatzConnect Service',
    category: 'Background Services',
    cpu: '0.3%',
    mem: '48 MB',
    color: '#ffad37',
    glyph: '⚡',
  },
  {
    id: 'audio',
    name: 'Windows Audio Graph',
    category: 'System Processes',
    cpu: '0.2%',
    mem: '32 MB',
    color: '#8bbcff',
    glyph: '◈',
  },
];

export default function FeaturesHub({
  connectionMode = 'lan',
  onModeChange,
  onGoToDownload,
}) {
  const [activeTab, setActiveTab] = useState('connectivity');

  // Biometric & Power State
  const [pcLocked, setPcLocked] = useState(true);
  const [authMethod, setAuthMethod] = useState('Fingerprint');
  const [powerFeedback, setPowerFeedback] = useState(
    'Windows Lock Screen active · Waiting for biometric'
  );

  // Task Manager State
  const [processes, setProcesses] = useState(INITIAL_PROCESSES);
  const [procCategory, setProcCategory] = useState('All');
  const [procSearch, setProcSearch] = useState('');
  const [focusedProc, setFocusedProc] = useState('Visual Studio Code');

  // Touchpad & Audio State
  const [speed, setSpeed] = useState(2.5);
  const [naturalScroll, setNaturalScroll] = useState(true);
  const [volume, setVolume] = useState(68);
  const [muted, setMuted] = useState(false);
  const [volStep, setVolStep] = useState(5);

  const isLan = connectionMode === 'lan';

  const handleBiometricUnlock = () => {
    setPcLocked(false);
    setPowerFeedback(`Unlocked via ${authMethod} · Desktop wallpaper synced`);
  };

  const handlePowerAction = (action) => {
    if (action === 'Lock') {
      setPcLocked(true);
      setPowerFeedback('PC locked remotely · Biometric unlock armed');
    } else {
      setPowerFeedback(`${action} command queued with safety confirmation`);
    }
  };

  const filteredProcesses = processes.filter((p) => {
    const matchesCat = procCategory === 'All' || p.category === procCategory;
    const matchesSearch = p.name
      .toLowerCase()
      .includes(procSearch.trim().toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <main className="page hub-page" id="features">
      <div className="hub-head">
        <span className="tag">Core Capabilities</span>
        <h1>Features built for zero-lag PC control.</h1>
        <p>
          Explore BeatzConnect across connectivity, process monitoring, precision input, and biometric security.
        </p>
      </div>

      {/* 4 Dedicated Feature Tabs */}
      <div className="hub-tabs" role="tablist" aria-label="Feature Categories">
        {FEATURE_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`hub-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Dual-Mode Connectivity */}
      {activeTab === 'connectivity' && (
        <section className="hub-panel" role="tabpanel">
          <div className="hub-split">
            <div className="hub-copy">
              <span className="tag">LAN + Cloud Relay</span>
              <h2>Dual-Mode Connectivity</h2>
              <p>
                Control your PC seamlessly over local Wi-Fi with instant QR code pairing and auto-discovery, or connect from anywhere via the zero-config Cloud Relay.
              </p>
              <ul className="f">
                <li>
                  <b>Direct Local Wi-Fi &amp; QR Pairing</b>
                  <span>Zero-cloud local packets with automatic LAN discovery and instant 6-digit or QR pairing.</span>
                </li>
                <li>
                  <b>Persistent Cloud Relay</b>
                  <span>Automatic reconnection with persistent pairing and live connection status &amp; latency indicator.</span>
                </li>
                <li>
                  <b>Windows 11 Desktop Companion</b>
                  <span>Live device glance card (battery, charging, connection indicators) and multi-tab workspace with system tray support.</span>
                </li>
              </ul>
            </div>

            <div className="proof-card">
              <div className="proof-head">
                <b>Live Transport Mode</b>
                <div className="dash-mode-switch" role="group" aria-label="Connectivity Mode">
                  <button
                    type="button"
                    className={`mode-btn ${isLan ? 'active' : ''}`}
                    onClick={() => onModeChange && onModeChange('lan')}
                  >
                    LAN Wi‑Fi
                  </button>
                  <button
                    type="button"
                    className={`mode-btn ${!isLan ? 'active' : ''}`}
                    onClick={() => onModeChange && onModeChange('relay')}
                  >
                    Cloud Relay
                  </button>
                </div>
              </div>

              <div className="dash-kv">
                <div>
                  <span>Status</span>
                  <b className="ok">● Connected</b>
                </div>
                <div>
                  <span>Route</span>
                  <b>{isLan ? 'Direct Local Network' : 'Persistent TLS Relay (443)'}</b>
                </div>
                <div>
                  <span>Endpoint</span>
                  <b>{isLan ? '192.168.1.24:8443' : 'relay.beatzconnect.io:443'}</b>
                </div>
                <div>
                  <span>Latency</span>
                  <b>{isLan ? '12 ms' : '34 ms'}</b>
                </div>
                <div>
                  <span>Recovery</span>
                  <b>Auto-reconnect armed · 15s keepalive</b>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: Live Windows Task Manager */}
      {activeTab === 'taskmgr' && (
        <section className="hub-panel" role="tabpanel">
          <div className="hub-split">
            <div className="hub-copy">
              <span className="tag">Native Process Control</span>
              <h2>Live Windows Task Manager</h2>
              <p>
                View all active foreground apps, background services, and Windows system processes with crisp native 32×32 application icons and fast delta icon caching.
              </p>
              <ul className="f">
                <li>
                  <b>32×32 Native App Icon Extraction</b>
                  <span>Every running process renders its true Windows application icon via fast delta caching.</span>
                </li>
                <li>
                  <b>Real-Time CPU &amp; Memory Stats</b>
                  <span>Category filters, instant search, sorting, and remote actions (Focus, Close Window, or End Task).</span>
                </li>
              </ul>
            </div>

            <div className="proof-card">
              <div className="proof-head">
                <b>Task Manager · 32×32 Native Icons</b>
                <span className="version-badge">Focused: {focusedProc}</span>
              </div>

              <div className="tm-toolbar">
                <input
                  type="search"
                  className="tm-search"
                  placeholder="Search processes..."
                  value={procSearch}
                  onChange={(e) => setProcSearch(e.target.value)}
                  aria-label="Search processes"
                />
                <div className="tm-filters">
                  {[
                    'All',
                    'Foreground Apps',
                    'Background Services',
                    'System Processes',
                  ].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`chip-btn ${procCategory === cat ? 'active' : ''}`}
                      onClick={() => setProcCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="tm-list">
                {filteredProcesses.map((proc) => (
                  <div key={proc.id} className="tm-row">
                    <div
                      className="tm-icon-32"
                      style={{
                        borderColor: proc.color,
                        color: proc.color,
                        background: `${proc.color}18`,
                      }}
                      title="32×32 Native App Icon"
                    >
                      {proc.glyph}
                    </div>
                    <div className="tm-info">
                      <b>{proc.name}</b>
                      <span>{proc.category}</span>
                    </div>
                    <div className="tm-stats">
                      <span>CPU {proc.cpu}</span>
                      <span>RAM {proc.mem}</span>
                    </div>
                    <div className="tm-actions">
                      <button
                        type="button"
                        className="mini-btn"
                        onClick={() => setFocusedProc(proc.name)}
                      >
                        Focus
                      </button>
                      <button
                        type="button"
                        className="mini-btn danger"
                        onClick={() =>
                          setProcesses((prev) =>
                            prev.filter((item) => item.id !== proc.id)
                          )
                        }
                      >
                        End
                      </button>
                    </div>
                  </div>
                ))}
                {filteredProcesses.length === 0 && (
                  <div className="tm-empty">
                    No matching processes.{' '}
                    <button
                      type="button"
                      className="mini-btn"
                      onClick={() => {
                        setProcesses(INITIAL_PROCESSES);
                        setProcCategory('All');
                        setProcSearch('');
                      }}
                    >
                      Reset List
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: Precision Touchpad & Master Audio */}
      {activeTab === 'touchpad' && (
        <section className="hub-panel" role="tabpanel">
          <div className="hub-split">
            <div className="hub-copy">
              <span className="tag">Zero-Lag Input &amp; Audio</span>
              <h2>Precision Touchpad, Keyboard &amp; Master Audio</h2>
              <p>
                Smooth cursor control with customizable speed (0.5x – 5.0x), dynamic swipe acceleration, multi-touch gestures, quick arrow keys, and a slide-up full keyboard—paired with bidirectional Master Audio control.
              </p>
              <ul className="f">
                <li>
                  <b>Multi-Touch &amp; Instant Speed Drawer</b>
                  <span>Tap to click, double-tap, long-press right click, two-finger scroll with Natural Scrolling toggle, and an on-screen speed slider.</span>
                </li>
                <li>
                  <b>Master Audio &amp; Physical Volume Buttons</b>
                  <span>0%–100% bidirectional volume &amp; mute sync, Now Playing status, and hardware volume button steps (2%, 5%, or 10%).</span>
                </li>
              </ul>
            </div>

            <div className="proof-card">
              <div className="proof-head">
                <b>Touchpad Speed &amp; Master Audio</b>
                <span className="version-badge">{speed.toFixed(1)}× Speed</span>
              </div>

              <div className="dash-slider-box">
                <div className="dash-slider-head">
                  <span>Pointer Speed (0.5× – 5.0×)</span>
                  <b>{speed.toFixed(1)}×</b>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="5.0"
                  step="0.1"
                  value={speed}
                  onChange={(e) => setSpeed(parseFloat(e.target.value))}
                  aria-label="Touchpad pointer speed"
                />
              </div>

              <div className="tp-toggles">
                <button
                  type="button"
                  className={`chip-btn ${naturalScroll ? 'active' : ''}`}
                  onClick={() => setNaturalScroll((n) => !n)}
                >
                  Natural Scrolling: {naturalScroll ? 'ON' : 'OFF'}
                </button>
                <span className="chip-btn active">Swipe Accel: Dynamic</span>
              </div>

              <div className="audio-box">
                <div className="audio-top">
                  <button
                    type="button"
                    className={`chip-btn ${muted ? 'active' : ''}`}
                    onClick={() => setMuted((m) => !m)}
                  >
                    {muted ? '🔇 Muted' : '🔊 Master Volume'}
                  </button>
                  <b className="audio-val">{muted ? '0%' : `${volume}%`}</b>
                </div>

                <input
                  type="range"
                  min="0"
                  max="100"
                  value={muted ? 0 : volume}
                  onChange={(e) => {
                    setMuted(false);
                    setVolume(parseInt(e.target.value, 10));
                  }}
                  aria-label="Master Volume"
                />

                <div className="audio-steps">
                  <span>Volume Step:</span>
                  {[2, 5, 10].map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`chip-btn ${volStep === s ? 'active' : ''}`}
                      onClick={() => setVolStep(s)}
                    >
                      {s}%
                    </button>
                  ))}
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => {
                      setMuted(false);
                      setVolume((v) => Math.max(0, v - volStep));
                    }}
                  >
                    −{volStep}%
                  </button>
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => {
                      setMuted(false);
                      setVolume((v) => Math.min(100, v + volStep));
                    }}
                  >
                    +{volStep}%
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: Biometric Unlock & Home Monitor */}
      {activeTab === 'biometric' && (
        <section className="hub-panel" role="tabpanel">
          <div className="hub-split">
            <div className="hub-copy">
              <span className="tag">Security &amp; Home Monitor</span>
              <h2>Biometric Windows Unlock &amp; Live Wallpaper Sync</h2>
              <p>
                Unlock your Windows lock screen securely using your phone’s Fingerprint or Face ID authentication, while monitoring your live PC wallpaper and lock/unlock state in real time.
              </p>
              <ul className="f">
                <li>
                  <b>Fingerprint &amp; Face ID PC Unlock</b>
                  <span>Authenticate on your phone to unlock Windows instantly without typing your PIN.</span>
                </li>
                <li>
                  <b>Live PC Wallpaper Sync</b>
                  <span>Automatic desktop wallpaper sync on connect directly inside your phone&apos;s Home dashboard.</span>
                </li>
                <li>
                  <b>Remote Power Control</b>
                  <span>One-tap Lock, Sleep, Restart, and Shutdown actions with optional safety confirmation.</span>
                </li>
              </ul>
            </div>

            <div className="proof-card">
              <div className="proof-head">
                <b>Live Wallpaper &amp; Lock Sync Proof</b>
                <span className={`state-pill ${pcLocked ? 'locked' : 'unlocked'}`}>
                  {pcLocked ? '🔒 PC Locked' : '🔓 PC Unlocked'}
                </span>
              </div>

              <div
                className={`wallpaper-proof ${pcLocked ? 'is-locked' : 'is-unlocked'}`}
              >
                <div className="wallpaper-overlay">
                  <div className="wp-time">
                    {pcLocked ? '07:55' : 'Desktop Active'}
                  </div>
                  <div className="wp-status">{powerFeedback}</div>
                </div>
              </div>

              <div className="bio-controls">
                <div className="bio-methods" role="group" aria-label="Biometric Method">
                  {['Fingerprint', 'Face ID'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`chip-btn ${authMethod === m ? 'active' : ''}`}
                      onClick={() => setAuthMethod(m)}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="btn bio-unlock-btn"
                  onClick={handleBiometricUnlock}
                >
                  {pcLocked
                    ? `Unlock PC with ${authMethod}`
                    : `Verified (${authMethod})`}
                </button>
              </div>

              <div className="power-row">
                {['Lock', 'Sleep', 'Restart', 'Shutdown'].map((act) => (
                  <button
                    key={act}
                    type="button"
                    className="power-btn"
                    onClick={() => handlePowerAction(act)}
                  >
                    {act}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="hub-footer-cta">
        <button type="button" className="btn" onClick={onGoToDownload}>
          Download &amp; View What&apos;s New
        </button>
      </div>
    </main>
  );
}
