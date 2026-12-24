import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { ENV } from "./config/env";
import "./styles/balatro-theme.css";

const isBalatroVaultRoute = ENV.SOLO_ENABLED && /^\/(balatro|admin|solo(\/admin)?)\/?$/.test(location.pathname);
if (isBalatroVaultRoute) document.title = `Balatro | ${ENV.BRAND_NAME}`;

const Entry = isBalatroVaultRoute
  ? lazy(() => import("./solo-vault/Gate"))
  : lazy(async () => ({ default: (await import("./App")).App }));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Suspense><Entry /></Suspense>
  </StrictMode>
);
