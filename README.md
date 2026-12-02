# Benedix.co

A lightweight public entry point and modular personal digital platform.

## Project context

Start with [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md), the portable source of truth for product goals, current infrastructure, constraints, and confirmed decisions.

## Architecture

Benedix.co uses a hybrid architecture: one central identity service and authenticated platform shell, with integrated capabilities and independently deployable applications where justified.

See [Platform Architecture](./docs/architecture/PLATFORM_ARCHITECTURE.md) for the approved target design and [platform/README.md](./platform/README.md) for current Cloudflare services.

## Current domain architecture

- `benedix.co` — public homepage.
- `home.benedix.co` — authenticated platform shell and integrated admin routes.
- `auth.benedix.co` — central authentication API.
- Future applications may receive dedicated subdomains when independent deployment is justified.

## Repository structure

- `index.html` — current public homepage.
- `assets/brand/` — approved Benedix brand assets.
- `apps/` — application source areas and future application roots.
- `platform/auth-worker/` — central identity and authentication Worker.
- `docs/architecture/` — architecture decisions and technical documentation.
- `PROJECT_CONTEXT.md` — portable project context.

## Deployment

The existing Cloudflare Pages project `benedix-co` remains connected to the repository root and `main`. Do not change its root/output configuration until a preview deployment has been verified.

The authentication Worker and D1 database are production services. Preserve their bindings, secrets, and existing email infrastructure during unrelated work.

## Working rules

- Keep user-facing product interfaces in English.
- Follow the device's light/dark preference; do not introduce a manual theme toggle without an explicit decision.
- Never commit passwords, tokens, secrets, or private user data.
- Do not create production subdomains, Access applications, databases, buckets, or paid resources without a concrete feature requirement and an explicit deployment plan.
- Do not modify EmailWorker, MX/SPF/DKIM records, or email routing as part of platform work.
