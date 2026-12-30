import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useI18n, useUiPrefs } from "../../i18n/use-i18n";
import "../../styles/aurora-shell.css";

interface AuroraDialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  descriptionId?: string;
  wide?: boolean;
  flush?: boolean;
  className?: string;
}

export function AuroraDialog({ title, onClose, children, descriptionId, wide = false, flush = false, className = "" }: AuroraDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { t } = useI18n();
  const lowMotion = useUiPrefs((s) => s.lowMotion);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    // Keep the title and examples in view when the first action is below the fold.
    dialog.querySelector<HTMLElement>("input:not([type='hidden']), button:not(.aurora-close)")?.focus({ preventScroll: true });
    dialog.scrollTop = 0;
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return createPortal(
    <dialog
      ref={ref}
      className={className ? `aurora-modal ${className}` : "aurora-modal"}
      data-wide={wide}
      data-flush={flush}
      data-low-motion={lowMotion}
      role={descriptionId ? "alertdialog" : undefined}
      aria-describedby={descriptionId}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="aurora-content">
        <button type="button" className="aurora-close" aria-label={t("close")} onClick={onClose}>
          <X size={17} />
        </button>
        <h2 id={titleId} className={flush ? "sr-only" : "aurora-title"}>
          {title}
        </h2>
        {children}
      </div>
    </dialog>,
    document.body
  );
}
