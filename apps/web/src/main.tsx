import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./App";
import "./index.css";
import "./pages/auth/auth.css";

/**
 * Resolve the application root.
 *
 * Failing explicitly is preferable to silently rendering
 * an empty page when the HTML entry point is misconfigured.
 */
const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error(
    'DriveOptima initialization failed: missing DOM element with id="root".',
  );
}

/**
 * Initialize the React application.
 *
 * StrictMode intentionally enables additional development checks.
 * It does not introduce duplicate production rendering.
 */
const root = createRoot(rootElement);

root.render(
  <StrictMode>
    <App />
  </StrictMode>,
);

/**
 * Support graceful disposal during development environments
 * that expose the standard Vite HMR lifecycle.
 */
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    root.unmount();
  });
}
