# Platform Shell

This is the source boundary for the authenticated Benedix platform UI currently served at `home.benedix.co`.

## Current extraction milestone

The first refactoring step separates presentation from identity/session logic inside the existing Worker project:

- `platform/auth-worker/src/ui/page.ts` — shared HTML document shell, global CSS, header, logo links, footer, theme behavior, and logout control.
- `platform/auth-worker/src/ui/views.ts` — Home, User Creation, and User Overview page rendering.
- `platform/auth-worker/src/index.ts` — request routing, session validation, API handling, and server-side role checks.

This is an intermediate boundary. The UI modules are still compiled as part of the existing Worker so production behavior and deployment configuration remain unchanged. The next migration step can move the platform UI into this app directory after a build/preview setup exists.

## Migration sequence

1. Separate page shell and route views from authentication/session code. **Completed on this branch.**
2. Establish a reproducible TypeScript/Worker build and test workflow.
3. Move the platform UI source into this app directory without breaking module resolution or the current Worker deployment.
4. Keep authentication, session validation, and authorization in the central identity/API service.
5. Verify the generated Worker in preview, then migrate the live `home.benedix.co` route only after validation.

## Invariants

- No production deployment is changed by this branch.
- Keep current URLs and behavior until a separately tested migration is approved.
- Continue using the central Benedix identity service; do not introduce app-specific passwords.
- Keep admin authorization enforced server-side.
- Preserve system light/dark mode and existing brand assets.
- Keep user-facing UI in English.
