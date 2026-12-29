# Balatro

The Worker mounts the private game at `/api/solo`. The game state and commands are versioned separately from multiplayer rooms.

## Configure

- Run `npm --prefix backend run db:migrate:local` locally. Set a real D1 database ID before deploying.
- Use ignored `backend/.dev.vars` locally and Worker secrets in production.
  Set `SOLO_ADMIN_USERNAME` to the chosen administrator username, `SOLO_ADMIN_EMAIL` and `SOLO_APPROVER_EMAIL` to the private mailbox,
  `SOLO_ADMIN_PASSWORD` to a strong unique initial password (at least 6 characters in production),
  `SOLO_JWT_SECRET` to a random signing key of at least 32 characters, and `PUBLIC_API_URL` to the API origin.
  The first login or access request provisions the Owner. Changing the password variable does not overwrite an existing hash.
- For [Resend](https://resend.com/docs/api-reference/emails/send-email), set `RESEND_API_KEY` and `SOLO_MAIL_FROM` to an address on a verified sending domain.
  Set `SOLO_MAIL_REPLY_TO` to the mailbox where replies should go. It can be a Gmail address and appears in the email's Reply-To header.
  Disable email link tracking. When the key is empty in development, treat terminal links like passwords.
  A link allows a single GET decision without login. Mail scanners that fetch links can act on the request.
  Keep query strings out of access logs. The approval link displays only the outcome. Admin actions can issue a password for manual delivery.
  Approving a request sends the temporary password to the email address on that request. If Resend is unavailable, the admin panel can copy the password for manual delivery.
  Player recovery sends a code to the registered email. Codes expire after 15 minutes. The reset form accepts the code once and asks the player to sign in with their new password. Admin can reveal a temporary password in the issuance panel.
- Use `/admin` for approvals and `/solo` for access requests, login and gameplay.
- Migration `0005_solo_owner.sql` marks the one existing administrator as Owner in place. Keep the original Worker account settings. The Owner retains Master mode, can create Admins, promote or demote accounts and delete Players.
- Admins can create Players, review requests, lock or unlock Players and issue new Player passwords. Staff accounts sign in with their password. Promotion issues a fresh password. Both role changes end existing sessions and preserve the account ID and saves.

## API

All POST requests take JSON. Pass `Authorization: Bearer <token>` after login. New sessions use signed JWTs that expire after 24 hours. Bans and password resets revoke existing sessions.

| Method | Path | Body or result |
| --- | --- | --- |
| POST | /request-access | username, email, optional note |
| GET | /email-decision | token and action query parameters |
| POST | /login | username and password |
| POST | /forgot-password | registered email |
| POST | /reset-password | email code and newPassword |
| POST | /change-password | currentPassword and newPassword of at least 6 characters for the signed-in account, then a replacement session |
| GET | /session | current session status |
| GET | /admin | viewer role, staff list, pending requests and player accounts |
| POST | /admin | action create with username, email and optional role (PLAYER or ADMIN), or approve, reject, reset, ban, unban, promote, demote, delete with id |
| GET | /catalog | deck, stake, blind, challenge and card catalogs |
| GET | /save | revision, profile and current run |
| POST | /action | revision and command from contracts/solo.ts |

The server accepts commands only. Fetch the current snapshot again after HTTP 409.
Deleting a player also deletes their profile, saved run and pending password reset codes.

## Run data

The Worker stores a revisioned, schema 2 JSON save per account. Earlier saves cannot resume. Updating language or onboarding preferences preserves the old save until the player starts a new run. The server restores references from physical card IDs after JSON loading and applies each command to a copy before committing with D1.

- Start with `startRun`. Master requires the authenticated Owner account. Challenge IDs are zero based.
- Use physical IDs for both reorder commands and for consumable targets. The server resolves targets in current hand order.
- Only the server stores the shuffled pile and stream counters. The normal run seed is revealed at the end of play. A custom seed or master run does not award unlocks.
- `catalog-jokers-batch1.ts` covers orders 1–50. The remaining definitions supply metadata and selected interactions, including copy and legendary effects. The shop pool in `items.ts` restricts offers to supported effects.
- Local scoring references go in `docs/references/balatro-calculator-mit` and `docs/references/balatro-wiki-data`. Tests that require these files use them when present. Worker tests use local D1 and an intercepted mail transport.
- Run `npm run check:fast` from the workspace root. The solo harness runs 600 single-player simulations when the solo code changes.
