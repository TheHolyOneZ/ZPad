import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { openUrl } from "@tauri-apps/plugin-opener";
import { Dialog } from "./primitives/Dialog";
import { Icon, type IconName } from "./primitives/Icon";

const LINKS: Array<{ label: string; sub: string; url: string; icon: IconName }> = [
  { label: "Source code", sub: "github.com/TheHolyOneZ/ZPad", url: "https://github.com/TheHolyOneZ/ZPad", icon: "github" },
  { label: "Report a problem", sub: "GitHub issues", url: "https://github.com/TheHolyOneZ/ZPad/issues", icon: "alert" },
  { label: "Website", sub: "zsync.eu/zpad", url: "https://zsync.eu/zpad/", icon: "globe" },
  { label: "More by TheHolyOneZ", sub: "zsync.eu", url: "https://zsync.eu", icon: "external" },
];

export function AboutModal({ onClose }: { onClose: () => void }) {
  const [version, setVersion] = useState<string | null>(null);

  useEffect(() => {
    getVersion().then(setVersion).catch(() => setVersion(null));
  }, []);

  return (
    <Dialog onClose={onClose} labelledBy="about-title" width={460}>
      <div className="zp-about">
        <button type="button" className="zp-close" onClick={onClose} aria-label="Close">
          <Icon name="x" size={14} />
        </button>
        <div className="zp-about-head">
          <svg width="40" height="40" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M3.5 3.5h9l-9 8" stroke="var(--zp-text-1)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M3.5 12.5h9" stroke="var(--zp-accent)" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <div>
            <h2 id="about-title" className="zp-about-name">ZPad</h2>
            <p className="zp-about-ver">{version ? `Version ${version}` : " "}</p>
          </div>
        </div>
        <p className="zp-about-text">
          A plain-text editor for Windows, macOS and Linux, with tabs, split panes, floating notes and a Markdown preview.
        </p>
        <div className="zp-about-links">
          {LINKS.map((l) => (
            <button key={l.url} type="button" className="zp-about-link" onClick={() => openUrl(l.url).catch(() => {})} title={l.url}>
              <Icon name={l.icon} size={16} />
              <span style={{ minWidth: 0 }}>
                {l.label}
                <small>{l.sub}</small>
              </span>
            </button>
          ))}
        </div>
        <div className="zp-about-foot">
          Made by TheHolyOneZ. Free software under the GNU GPL v3.
          <div className="zp-about-stack">Built with Tauri, React, CodeMirror and GSAP. Set in Atkinson Hyperlegible.</div>
        </div>
      </div>
    </Dialog>
  );
}
