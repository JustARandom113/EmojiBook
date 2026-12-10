import { useEffect, useState } from "react";
import { DecodePanel } from "./components/DecodePanel";
import { EncodePanel } from "./components/EncodePanel";

type Theme = "light" | "dark";

function initialTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function SunIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <circle cx="8" cy="8" r="3" />
      <path d="M8 1.2v1.4M8 13.4v1.4M1.2 8h1.4M13.4 8h1.4M3.2 3.2l1 1M11.8 11.8l1 1M12.8 3.2l-1 1M4.2 11.8l-1 1" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <path d="M13.2 10.4A5.6 5.6 0 0 1 5.6 2.8a5.6 5.6 0 1 0 7.6 7.6Z" />
    </svg>
  );
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const nextTheme = theme === "dark" ? "light" : "dark";

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("emojibook-theme", theme);
    } catch {}
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#0f141a" : "#f1ede4");
  }, [theme]);

  return (
    <div className="app">
      <header className="page-header">
        <div className="brand">
          <img className="brand-icon" src="/icon-192.png" alt="" width={38} height={38} />
          <div>
            <h1>Emojibook</h1>
            <p>Words to emoji and back.</p>
          </div>
        </div>
        <button
          className="theme-toggle"
          type="button"
          onClick={() => setTheme(nextTheme)}
          aria-label={`Switch to ${nextTheme} mode`}
          title={`Switch to ${nextTheme} mode`}
        >
          {nextTheme === "dark" ? <MoonIcon /> : <SunIcon />}
          <span>{nextTheme === "dark" ? "Dark" : "Light"}</span>
        </button>
      </header>

      <main className="workbench">
        <EncodePanel />
        <DecodePanel />
      </main>

      <footer className="page-footer">
        <span>Same key for everyone.</span>
        <span>Not encryption.</span>
      </footer>
    </div>
  );
}
