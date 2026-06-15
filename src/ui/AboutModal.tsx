import { createPortal } from "react-dom";
import { openUrl } from "@tauri-apps/plugin-opener";

interface AboutModalProps {
  onClose: () => void;
}

const TECH_STACK = [
  { name: "Tauri v2", role: "Native shell" },
  { name: "React 19", role: "UI framework" },
  { name: "CodeMirror 6", role: "Editor engine" },
  { name: "TypeScript 5", role: "Language" },
  { name: "Rust", role: "Backend" },
  { name: "SQLite", role: "Persistence" },
  { name: "KaTeX", role: "Math rendering" },
  { name: "Mermaid", role: "Diagrams" },
];

const LINKS: { label: string; sub: string; url: string; kind: "gh" | "web" }[] = [
  {
    label: "ZPad on GitHub",
    sub: "github.com/TheHolyOneZ/ZPad",
    url: "https://github.com/TheHolyOneZ/ZPad",
    kind: "gh",
  },
  {
    label: "ZPad Website",
    sub: "zsync.eu/zpad",
    url: "https://zsync.eu/zpad/",
    kind: "web",
  },
  {
    label: "TheHolyOneZ on GitHub",
    sub: "github.com/TheHolyOneZ",
    url: "https://github.com/TheHolyOneZ",
    kind: "gh",
  },
  {
    label: "More Projects",
    sub: "zsync.eu",
    url: "https://zsync.eu",
    kind: "web",
  },
];

function GithubIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0 }}>
      <path d="M12 0C5.37 0 0 5.373 0 12c0 5.303 3.438 9.8 8.207 11.387.6.11.793-.26.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.73.083-.73 1.205.085 1.84 1.237 1.84 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.76-1.605-2.665-.3-5.467-1.332-5.467-5.93 0-1.31.468-2.381 1.235-3.221-.123-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.3 1.23A11.5 11.5 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.29-1.552 3.296-1.23 3.296-1.23.653 1.652.242 2.873.12 3.176.77.84 1.233 1.911 1.233 3.221 0 4.61-2.807 5.625-5.48 5.921.43.372.814 1.102.814 2.222v3.293c0 .32.192.694.8.576C20.565 21.796 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
    </svg>
  );
}

function WebIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <circle cx="12" cy="12" r="10"/>
      <line x1="2" y1="12" x2="22" y2="12"/>
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  );
}

export function AboutModal({ onClose }: AboutModalProps) {
  function handleLink(url: string) {
    openUrl(url).catch(() => {});
  }

  return createPortal(
    <div className="zp-about-overlay" onClick={onClose} aria-modal="true" role="dialog" aria-label="About ZPad">
      <div className="zp-about-card" onClick={(e) => e.stopPropagation()}>


        <button className="zp-about-close" onClick={onClose} title="Close" aria-label="Close about">✕</button>


        <div className="zp-about-brand-row">
          <div className="zp-about-logo">Z</div>
          <div className="zp-about-hero">
            <div className="zp-about-name">ZPad</div>
            <div className="zp-about-version-row">
              <span className="zp-about-version">v0.1.0</span>
              <span className="zp-about-license-chip">GPL-3.0</span>
            </div>
          </div>
        </div>

        <p className="zp-about-tagline">
          A fast, native, distraction-free text editor<br />
          for Windows, macOS, and Linux.
        </p>


        <div className="zp-about-section">
          <div className="zp-about-section-label">Built with</div>
          <div className="zp-about-stack-grid">
            {TECH_STACK.map((t) => (
              <div key={t.name} className="zp-about-stack-pill">
                <span className="zp-about-stack-name">{t.name}</span>
                <span className="zp-about-stack-role">{t.role}</span>
              </div>
            ))}
          </div>
        </div>


        <div className="zp-about-section">
          <div className="zp-about-section-label">Created by</div>
          <div className="zp-about-credit-row">
            <div className="zp-about-credit-avatar">T</div>
            <div className="zp-about-credit-info">
              <span className="zp-about-credit-name">TheHolyOneZ</span>
              <span className="zp-about-credit-role">Designer &amp; Developer</span>
            </div>
          </div>
        </div>


        <div className="zp-about-section">
          <div className="zp-about-section-label">Links</div>
          <div className="zp-about-links-grid">
            {LINKS.map((link) => (
              <button
                key={link.url}
                className="zp-about-link-btn"
                onClick={() => handleLink(link.url)}
                title={link.url}
              >
                <span className="zp-about-link-icon">
                  {link.kind === "gh" ? <GithubIcon /> : <WebIcon />}
                </span>
                <span className="zp-about-link-text">
                  <span className="zp-about-link-label">{link.label}</span>
                  <span className="zp-about-link-sub">{link.sub}</span>
                </span>
                <svg className="zp-about-link-arrow" width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M2 8L8 2M8 2H3M8 2v5"/>
                </svg>
              </button>
            ))}
          </div>
        </div>


        <div className="zp-about-footer">
          Free and open-source software — GNU General Public License v3.0
        </div>

      </div>
    </div>,
    document.body
  );
}
