import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/atkinson-hyperlegible-next/400.css";
import "@fontsource/atkinson-hyperlegible-next/400-italic.css";
import "@fontsource/atkinson-hyperlegible-next/500.css";
import "@fontsource/atkinson-hyperlegible-next/700.css";
import "@fontsource/atkinson-hyperlegible-mono/400.css";
import "@fontsource/atkinson-hyperlegible-mono/700.css";
import "./styles/tailwind.css";
import { ErrorBoundary } from "./ui/ErrorBoundary";
import { applyTheme } from "./theme/themes";

applyTheme("dark-glass", 1);

document.addEventListener("contextmenu", (e) => e.preventDefault());

const params = new URLSearchParams(window.location.search);
const windowType = params.get("window");

if (params.get("opaque") === "true" || (window as unknown as { __ZPAD_OPAQUE__?: boolean }).__ZPAD_OPAQUE__) {
  document.documentElement.classList.add("zp-opaque");
}

async function mount() {
  const root = document.getElementById("root")!;

  if (windowType === "pin") {
    const { PinWindow } = await import("./app/PinWindow");
    createRoot(root).render(
      <StrictMode>
        <ErrorBoundary>
          <PinWindow />
        </ErrorBoundary>
      </StrictMode>
    );
  } else {
    const { App } = await import("./app/App");
    const { ToastHost } = await import("./ui/ToastHost");
    createRoot(root).render(
      <StrictMode>
        <ErrorBoundary>
          <App />
          <ToastHost />
        </ErrorBoundary>
      </StrictMode>
    );
  }
}

mount();
