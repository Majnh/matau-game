import { z } from "zod";
import { send } from "./access";
import { accountPassword, fail, hash, identity, mac, random, reserve, type Config, type Ctx } from "./security";

const resetLifetime = 15 * 60 * 1000;
const resendDelay = 60 * 1000;
const resetHash = (config: Config, code: string) => mac(config, "password-reset/" + code);

export async function forgotPassword(c: Ctx) {
  const config = c.var.config;
  const { email } = identity.pick({ email: true }).strict().parse(c.var.input);
  if (!config.RESEND_API_KEY || !config.SOLO_MAIL_FROM) fail(503, "Password recovery email unavailable");
  await reserve(c, "forgot-password", 5);
  const code = random();
  const tokenHash = await resetHash(config, code);
  const now = Date.now();
  const db = config.DB;
  const [, created] = await db.batch([
    db.prepare("DELETE FROM solo_password_resets WHERE expires_at<=?").bind(now),
    db.prepare(`INSERT INTO solo_password_resets(token_hash,user_id,user_version,created_at,expires_at)
      SELECT ?,u.id,u.version,?,? FROM solo_users u WHERE u.email=? AND u.role='PLAYER' AND u.status='ACTIVE'
      AND NOT EXISTS(SELECT 1 FROM solo_password_resets r WHERE r.user_id=u.id AND r.user_version=u.version AND r.token_hash NOT LIKE 'login:%' AND r.created_at>?)`)
      .bind(tokenHash, now, now + resetLifetime, email, now - resendDelay),
  ]);
  if (created?.meta.changes) c.executionCtx.waitUntil(deliverCode(config, email, code, tokenHash));
  return c.json({ ok: true }, 202);
}

async function deliverCode(config: Config, email: string, code: string, tokenHash: string) {
  const sent = await send(config, email, "MaTau Premium · Password reset",
    "<h2>MaTau Premium</h2><p>Mã đặt lại mật khẩu / Password reset code</p><code>" + code + "</code>" +
    "<p>Mã có hiệu lực 15 phút và dùng một lần. / The code expires in 15 minutes and can only be used once.</p>");
  if (!sent) await config.DB.prepare("DELETE FROM solo_password_resets WHERE token_hash=?").bind(tokenHash).run();
}

export async function resetPassword(c: Ctx) {
  const config = c.var.config;
  const { code, newPassword } = z.object({
    code: z.string().trim().regex(/^[\w-]{24}$/),
    newPassword: accountPassword,
  }).strict().parse(c.var.input);
  await reserve(c, "reset-password", 5);
  const tokenHash = await resetHash(config, code);
  const db = config.DB;
  const reset = await db.prepare(`SELECT r.user_id,r.user_version,u.email FROM solo_password_resets r
    JOIN solo_users u ON u.id=r.user_id AND u.version=r.user_version AND u.status='ACTIVE'
    WHERE r.token_hash=? AND r.expires_at>?`).bind(tokenHash, Date.now()).first<{ user_id: string; user_version: number; email: string }>();
  if (!reset) fail(400, "Invalid or expired reset code");
  const digest = await hash(newPassword);
  const [updated] = await db.batch([
    db.prepare(`UPDATE solo_users SET password_hash=?,version=version+1 WHERE id=? AND version=? AND role='PLAYER' AND status='ACTIVE'
      AND EXISTS(SELECT 1 FROM solo_password_resets WHERE token_hash=? AND expires_at>?)`)
      .bind(digest, reset.user_id, reset.user_version, tokenHash, Date.now()),
    db.prepare("DELETE FROM solo_password_resets WHERE user_id=? AND user_version<=? AND changes()=1")
      .bind(reset.user_id, reset.user_version),
  ]);
  if (!updated?.meta.changes) fail(400, "Invalid or expired reset code");
  c.executionCtx.waitUntil(send(config, reset.email, "MaTau Premium · Password changed",
    "<h2>MaTau Premium</h2><p>Mật khẩu của bạn đã được đặt lại. / Your password has been reset.</p>" +
    "<p>Nếu bạn không thực hiện thao tác này, hãy liên hệ quản trị viên. / If you did not request this change, contact the administrator.</p>"));
  return c.json({ ok: true });
}
