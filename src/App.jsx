import { useState, useEffect, useCallback } from "react";
import "./App.css";

const DHIKR_LIST = [
  { arabic: "سُبْحَانَ اللَّهِ", label: "SubhanAllah" },
  { arabic: "الْحَمْدُ لِلَّهِ", label: "Alhamdulillah" },
  { arabic: "اللَّهُ أَكْبَرُ", label: "Allahu Akbar" },
  { arabic: "أَسْتَغْفِرُ اللَّهَ", label: "Astaghfirullah" },
];

const TARGETS = [33, 99, 0]; // 0 represents Infinity (∞)

function App() {
  const [count, setCount] = useState(() => {
    const saved = localStorage.getItem("tasbih_count");
    return saved ? parseInt(saved, 10) : 0;
  });
  const [target, setTarget] = useState(33);
  const [dhikrIndex, setDhikrIndex] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    localStorage.setItem("tasbih_count", count);
  }, [count]);

  const add = useCallback(() => {
    setCount((prev) => {
      const next = prev + 1;
      const hitTarget = target > 0 && next % target === 0;

      // Subtle haptic feedback on supported mobile devices
      if (navigator.vibrate) {
        navigator.vibrate(hitTarget ? [30, 40, 30] : 15);
      }
      return next;
    });

    setConfirmReset(false);
    setPulse(true);
    setTimeout(() => setPulse(false), 180);
  }, [target]);

  const minus = () => {
    if (count > 0) {
      setCount((prev) => prev - 1);
      setConfirmReset(false);
      if (navigator.vibrate) navigator.vibrate(10);
    }
  };

  const handleReset = () => {
    if (count === 0) return;
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 3000);
    } else {
      setCount(0);
      setConfirmReset(false);
      if (navigator.vibrate) navigator.vibrate(25);
    }
  };

  // Spacebar shortcut for desktop UX
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === "Space" && e.target.tagName !== "BUTTON") {
        e.preventDefault();
        add();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [add]);

  // Calculate rounds & circular progress
  const rounds = target > 0 ? Math.floor(count / target) : 0;
  const currentCycleCount =
    target > 0 ? (count > 0 && count % target === 0 ? target : count % target) : count;
  const progressPercent =
    target > 0 ? (currentCycleCount / target) * 100 : 100;

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (progressPercent / 100) * circumference;

  // Generate 7 visible 3D beads around the current count
  const visibleBeads = [-3, -2, -1, 0, 1, 2, 3].map((offset) => {
    const beadNum = count + offset;
    const isGoldMarker = beadNum > 0 && beadNum % 33 === 0;
    return { offset, beadNum, isGoldMarker };
  });

  const currentDhikr = DHIKR_LIST[dhikrIndex];

  return (
    <main className="scene">
      <div className="ambient-glow" />

      <section className="tasbih-device" aria-label="Digital Tasbih Counter">
        {/* Top Header & Target Selector */}
        <header className="device-header">
          <div className="brand">
            <span className="brand-dot" />
            <h1>TASBIH</h1>
          </div>

          <div className="target-pills" role="group" aria-label="Target count">
            {TARGETS.map((t) => (
              <button
                key={t}
                className={`pill ${target === t ? "active" : ""}`}
                onClick={() => setTarget(t)}
              >
                {t === 0 ? "∞" : t}
              </button>
            ))}
          </div>
        </header>

        {/* Dhikr Selector */}
        <div className="dhikr-bar">
          <button
            className="nav-arrow"
            onClick={() =>
              setDhikrIndex((prev) => (prev - 1 + DHIKR_LIST.length) % DHIKR_LIST.length)
            }
            aria-label="Previous Dhikr"
          >
            ‹
          </button>
          <div className="dhikr-text">
            <span className="dhikr-arabic">{currentDhikr.arabic}</span>
            <span className="dhikr-label">{currentDhikr.label}</span>
          </div>
          <button
            className="nav-arrow"
            onClick={() => setDhikrIndex((prev) => (prev + 1) % DHIKR_LIST.length)}
            aria-label="Next Dhikr"
          >
            ›
          </button>
        </div>

        {/* Recessed 3D OLED Screen */}
        <div className={`oled-bezel ${pulse ? "screen-pulse" : ""}`}>
          <div className="oled-screen">
            <div className="screen-meta">
              <span>ROUNDS: {rounds}</span>
              <span>TARGET: {target === 0 ? "FREE" : target}</span>
            </div>
            <div className="display-number" aria-live="polite">
              {String(count).padStart(4, "0")}
            </div>
          </div>
        </div>

        {/* 3D Animated Bead Track */}
        <div className="bead-track" aria-hidden="true">
          <div className="bead-string" />
          <div className="beads-row">
            {visibleBeads.map(({ offset, beadNum, isGoldMarker }) => (
              <span
                key={beadNum}
                className={`bead ${offset === 0 ? "bead-center" : ""} ${
                  isGoldMarker ? "bead-gold" : ""
                } ${beadNum < 0 ? "bead-empty" : ""}`}
              />
            ))}
          </div>
        </div>

        {/* Hero 3D Tactile Count Button + Progress Ring */}
        <div className="tap-zone">
          <svg className="progress-ring" width="196" height="196" viewBox="0 0 196 196">
            <circle
              className="progress-ring-bg"
              cx="98"
              cy="98"
              r={radius}
              strokeWidth="6"
            />
            <circle
              className="progress-ring-fill"
              cx="98"
              cy="98"
              r={radius}
              strokeWidth="6"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>

          <button
            className="main-tap-btn"
            onClick={add}
            aria-label="Increment Tasbih Count"
          >
            <span className="btn-inner-ring">
              <span className="tap-icon">+1</span>
              <span className="tap-sub">TAP / SPACE</span>
            </span>
          </button>
        </div>

        {/* Secondary Tactile Controls */}
        <footer className="secondary-controls">
          <button
            className="sec-btn"
            onClick={minus}
            disabled={count === 0}
            aria-label="Decrement count"
          >
            <span className="sec-icon">−</span>
            <span>Undo</span>
          </button>

          <button
            className={`sec-btn ${confirmReset ? "danger-confirm" : ""}`}
            onClick={handleReset}
            disabled={count === 0}
            aria-label="Reset count"
          >
            <span className="sec-icon">↺</span>
            <span>{confirmReset ? "Tap Again" : "Reset"}</span>
          </button>
        </footer>
      </section>
    </main>
  );
}

export default App;