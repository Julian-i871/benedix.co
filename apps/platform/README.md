# Platform Shell

The platform shell source lives in this application directory and is currently bundled into the central authentication Worker so that authenticated pages can be rendered only after server-side session validation.

## Source layout

- `src/ui/page.ts` — shared HTML document shell, global styles, header, theme behavior, and sign-out control.
- `src/ui/views.ts` — Home, User Creation, and User Overview page rendering.
- `platform/auth-worker/src/index.ts` — request routing, session validation, API handling, and server-side authorization.

## Current delivery model

This is a source-level application boundary, not yet a separately deployed service. The existing Worker imports and bundles the UI modules. That preserves the current protected routes and avoids duplicating identity/session logic in a second service.

## Next steps

1. Keep page rendering separate from identity/session code.
2. Maintain strict TypeScript checks and view tests in the Worker pipeline.
3. Add a fully isolated preview runtime with a separate test database and preview-only origins before changing production routing.
4. Only consider independent deployment if a concrete product requirement justifies the additional service boundary.

## Invariants

- No production deployment is changed by feature branches.
- Keep current URLs and behavior until a separately tested migration is approved.
- Continue using the central Benedix identity service; do not introduce app-specific passwords.
- Keep admin authorization enforced server-side.
- Preserve system light/dark mode and existing brand assets.
- Keep user-facing UI in English.
