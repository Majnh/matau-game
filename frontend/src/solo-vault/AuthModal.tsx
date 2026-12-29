import { AuroraDialog } from "../components/aurora/AuroraDialog";
import { useI18n } from "../i18n/use-i18n";
import type { SoloSession } from "./api/soloClient";
import { AuthForm, type FormTab } from "./AuthForm";
import { ChangePassword } from "./ChangePassword";
import { useSoloStore } from "./store/soloStore";

export type AuthTab = FormTab | "change" | "admin";

interface AuthModalProps {
  open: boolean;
  initialTab?: AuthTab;
  onClose: () => void;
  onAuthenticated?: (session: SoloSession) => void;
}

export function AuthModal({ open, initialTab = "login", onClose, onAuthenticated }: AuthModalProps) {
  const { locale } = useI18n();
  const session = useSoloStore((s) => s.session);
  const setSession = useSoloStore((s) => s.setSession);
  if (!open) return null;

  const vi = locale === "vi";
  const admin = initialTab === "admin";
  const changing = initialTab === "change" && session;
  const title = changing
    ? (vi ? "Đổi mật khẩu" : "Change password")
    : admin
    ? (vi ? "Đăng nhập quản trị" : "Admin sign in")
    : (vi ? "Tài khoản MaTau Game" : "MaTau Game Account");

  return (
    <AuroraDialog title={`🔑 ${title}`} onClose={onClose}>
      {changing ? (
        <ChangePassword session={session} lang={locale} onDismiss={onClose} />
      ) : (
        <>
          <p className="aurora-intro">
            {admin
              ? (vi ? "Khu vực dành riêng cho OWNER và ADMIN." : "Restricted to OWNER and ADMIN accounts.")
              : vi
              ? "Đăng nhập 1 lần ngay tại Sảnh Chính để mở khóa toàn bộ Game Cao Cấp & đồng bộ tiến độ."
              : "Sign in once from the Main Lobby to unlock all Premium Games & sync progress."}
          </p>
          <AuthForm
            key={initialTab}
            lang={locale}
            adminOnly={admin}
            initialTab={initialTab === "change" || initialTab === "admin" ? "login" : initialTab}
            onAuthenticated={(next) => {
              setSession(next);
              onAuthenticated?.(next);
              if (!admin && !onAuthenticated) onClose();
            }}
          />
        </>
      )}
    </AuroraDialog>
  );
}
