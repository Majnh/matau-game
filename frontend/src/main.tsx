import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { ENV } from "./config/env";
import "./styles/balatro-theme.css";

const isSoloVaultRoute = ENV.SOLO_ENABLED && /^\/(balatro|vampire-survivors|admin|solo(\/admin)?)\/?$/.test(location.pathname);
if (isSoloVaultRoute) {
  const isVs = /^\/vampire-survivors\/?$/.test(location.pathname);
  document.title = `${isVs ? "Vampire Survivors" : "Balatro"} | ${ENV.BRAND_NAME}`;
}

const Entry = isSoloVaultRoute
  ? lazy(() => import("./solo-vault/Gate"))
  : lazy(async () => ({ default: (await import("./App")).App }));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Suspense><Entry /></Suspense>
  </StrictMode>
);
