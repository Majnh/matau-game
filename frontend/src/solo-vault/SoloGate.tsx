import { useState } from "react";
import { AuthForm } from "./AuthForm";
import type { SoloLocale } from "./i18n/solo-i18n";
import { PremiumHeader, PremiumLinks, BalatroLogoHeader, GateBottomDock, GateShowcasePanel } from "./SoloGateParts";
import { useSoloStore } from "./store/soloStore";

interface SoloGateProps {
  lang: SoloLocale;
  adminOnly?: boolean;
  onChangeLang: (lang: SoloLocale) => void;
  onOpenOptions?: () => void;
}

export function SoloGate({
  lang,
  adminOnly = false,
  onChangeLang,
  onOpenOptions,
}: SoloGateProps) {
  const setSession = useSoloStore((s) => s.setSession);
  const triggerWipe = useSoloStore((s) => s.triggerWipe);
  const [showcase, setShowcase] = useState(false);
  const vi = lang === "vi";
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-6 text-white">
      {onOpenOptions ? <BalatroLogoHeader /> : (
        <PremiumHeader vi={vi} />
      )}

      {showcase ? (
        <div className="solo-panel w-full max-w-md p-5">
          <GateShowcasePanel lang={lang} onBack={() => setShowcase(false)} />
        </div>
      ) : (
        <AuthForm legacy lang={lang} adminOnly={adminOnly} onAuthenticated={session => {
          triggerWipe();
          setSession(session);
        }} />
      )}
      {onOpenOptions ? <GateBottomDock
        lang={lang}
        onChangeLang={onChangeLang}
        onToggleShowcase={() => setShowcase(!showcase)}
        onOpenOptions={onOpenOptions}
      /> : (
        <PremiumLinks vi={vi} onChangeLang={onChangeLang} />
      )}
    </div>
  );
}
