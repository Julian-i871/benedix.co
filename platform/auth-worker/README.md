# Benedix authentication service

Initial authentication service for `auth.benedix.co` and `home.benedix.co`.

## Required secret

Set `ADMIN_BOOTSTRAP_TOKEN` as a Cloudflare Worker secret before exposing the service. It is used once to initialize `admin@benedix.co`; the bootstrap endpoint refuses all further initialization after an admin exists.

## Initial setup

1. Apply the D1 migration with Wrangler.
2. Set `ADMIN_BOOTSTRAP_TOKEN` using `wrangler secret put ADMIN_BOOTSTRAP_TOKEN`.
3. Deploy the Worker and bind D1 as `DB`.
4. Add custom domains `auth.benedix.co` and `home.benedix.co`.
5. Initialize the admin once by POSTing to `https://auth.benedix.co/api/bootstrap` with header `X-Bootstrap-Token` and JSON body `{"password":"..." }`.
6. Sign in at `benedix.co` (login UI is the next integration step).

Passwords are PBKDF2-SHA256 hashed. Session tokens are random, stored as SHA-256 hashes, and issued in Secure, HttpOnly cookies scoped to `.benedix.co`. Public registration is not implemented. Only an authenticated admin can create users.
