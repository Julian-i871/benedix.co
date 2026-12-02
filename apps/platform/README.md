# Platform Shell

This directory is the source boundary for the authenticated Benedix platform UI currently served at `home.benedix.co`.

## Current state

The production dashboard is still served by the central Worker in `platform/auth-worker`. This folder is being established as the maintainable application source for the future platform shell. No production route or deployment is changed by this scaffold.

## Migration sequence

1. Extract the shared HTML page shell and design layer from the Worker.
2. Move route-specific page rendering into focused modules (home, user creation, user overview).
3. Keep authentication, session validation, and user authorization in the central Worker/API.
4. Add a platform build/test harness and verify the generated output.
5. Migrate the live `home.benedix.co` route only after preview validation.

## Invariants

- Keep current URLs and behavior until a separately tested migration is approved.
- Continue using the central Benedix identity service; do not introduce app-specific passwords.
- Keep admin authorization enforced server-side.
- Preserve system light/dark mode and existing brand assets.
- Keep user-facing UI in English.
