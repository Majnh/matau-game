import { useId, useState } from "react";
import { Check, Link2, ShieldAlert, ShieldCheck } from "lucide-react";
import { useI18n } from "../../i18n/use-i18n";
import { AuroraDialog } from "./AuroraDialog";

type Alert = {
  title: string;
  message: string;
  value?: string;
  danger?: boolean;
  onConfirm?: () => void;
};

export function useAuroraAlert() {
  const [alert, showAlert] = useState<Alert>();
  const { locale, t } = useI18n();
  const vi = locale === "vi";
  const descriptionId = useId();
  const close = () => showAlert(undefined);
  const Icon = alert?.value ? Link2 : alert?.danger ? ShieldAlert : ShieldCheck;
  const dialog = alert && (
    <AuroraDialog title={alert.title} descriptionId={descriptionId} onClose={close} className="aurora-alert">
      <div className="flex items-start gap-3">
        <span className="alert-symbol" data-danger={alert.danger}>
          <Icon aria-hidden="true" size={22} />
        </span>
        <p id={descriptionId} className="min-w-0 text-sm leading-relaxed text-[#D6E4F2] [overflow-wrap:anywhere]">
          {alert.message}
        </p>
      </div>
      {alert.value && (
        <input className="mt-4 w-full" aria-label={alert.title} readOnly value={alert.value}
          onFocus={(event) => event.currentTarget.select()} onClick={(event) => event.currentTarget.select()} />
      )}
      <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-white/15 pt-4">
        {alert.onConfirm && (
          <button type="button" className="glass-btn" onClick={close}>{vi ? "Hủy" : "Cancel"}</button>
        )}
        <button type="button" className="mint-cta" data-danger={alert.danger}
          onClick={() => { close(); alert.onConfirm?.(); }}>
          <Check size={16} aria-hidden="true" />
          {alert.onConfirm ? alert.title : t("close")}
        </button>
      </div>
    </AuroraDialog>
  );
  return { showAlert, dialog };
}
