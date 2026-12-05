# Benedix authentication service

Authentication Worker for `auth.benedix.co` and `home.benedix.co`.

## Current Cloudflare deployment

- Worker: `benedix-platform-auth`
- D1 binding: `DB` → `benedix-platform-auth`
- Custom domains: `auth.benedix.co`, `home.benedix.co`
- Database schema: applied; reserved admin row: `admin@benedix.co`
- `ADMIN_BOOTSTRAP_TOKEN`: configured as a Cloudflare Worker secret
- The administrator was initialized successfully. Production login and logout have been verified by the site owner. The private home dashboard and account-management interface are being refined on a feature branch; do not deploy those changes until reviewed.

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

## MCP system health monitoring

The administrator dashboard calls the MCP health endpoint through this Worker. The Cloudflare Access service-token credentials stay server-side and are never exposed to the browser.

Before deploying the health-monitoring update, configure these two Worker secrets from this directory:

```bash
npx wrangler secret put MCP_ACCESS_CLIENT_ID
npx wrangler secret put MCP_ACCESS_CLIENT_SECRET
```

Use the existing **Benedix Claude MCP** service token's Client ID and Client Secret. Do not commit either value or paste the secret into chat. The same service token is already authorized by the MCP Access Service Auth policy.

## Deploy updates from source

From `platform/auth-worker`:

```bash
npx wrangler deploy
```

The Wrangler configuration binds the existing D1 database as `DB`. Do not recreate the database or apply the initial migration a second time.

## Security and behavior

- Passwords are hashed with PBKDF2-SHA256 (100,000 iterations).
- Random session tokens are stored only as SHA-256 hashes.
- Session cookies are Secure, HttpOnly, SameSite=Lax and scoped to `.benedix.co`.
- Public registration is disabled.
- Only an authenticated administrator can create `@benedix.co` user accounts.
- All current user-facing interfaces are English-only. German localization and a language switch are planned for a later phase.
- The current private home page is a protected Worker-served interface with Personal and Family spaces. These are placeholders, not yet functional application areas.
