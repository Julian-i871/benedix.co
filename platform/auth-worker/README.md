# Benedix authentication service

Authentication Worker for `auth.benedix.co` and `home.benedix.co`.

## Current Cloudflare deployment

- Worker: `benedix-platform-auth`
- D1 binding: `DB` → `benedix-platform-auth`
- Custom domains: `auth.benedix.co`, `home.benedix.co`
- Database schema: applied; reserved admin row: `admin@benedix.co`
- `ADMIN_BOOTSTRAP_TOKEN`: **not configured yet**
- The Worker is deployed, but admin initialization and end-to-end login verification are still pending.

The production website on the `main` branch has not been changed. The sign-in UI is currently on `feature/central-auth-home`.

## Initialize the administrator

Do not send a real password or bootstrap token in chat.

1. In a secure terminal, generate a long random bootstrap token, for example:
   `openssl rand -hex 32`
2. From `platform/auth-worker`, run:
   `npx wrangler secret put ADMIN_BOOTSTRAP_TOKEN`
   Paste the generated token when Wrangler prompts. Keep it private.
3. Send the one-time bootstrap request from the same terminal. Replace the placeholders locally; do not paste the password into chat:

   ```bash
   curl -X POST https://auth.benedix.co/api/bootstrap \
     -H "Content-Type: application/json" \
     -H "X-Bootstrap-Token: YOUR_BOOTSTRAP_TOKEN" \
     --data '{"password":"YOUR_NEW_ADMIN_PASSWORD"}'
   ```

   Choose a unique password with at least 14 characters. The bootstrap endpoint can initialize the administrator only once.

## Deploy updates from source

From `platform/auth-worker`:

```bash
npx wrangler deploy
```

The Wrangler configuration binds the existing D1 database as `DB`. Do not recreate the database or apply the initial migration a second time.

## Security and behavior

- Passwords are hashed with PBKDF2-SHA256 (310,000 iterations).
- Random session tokens are stored only as SHA-256 hashes.
- Session cookies are Secure, HttpOnly, SameSite=Lax and scoped to `.benedix.co`.
- Public registration is disabled.
- Only an authenticated administrator can create `@benedix.co` user accounts.
- The login and home interfaces are not considered production-verified until the first end-to-end test is complete.
