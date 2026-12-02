# Benedix.co — Project Context & Technical Brief

> **Purpose:** This document is the portable source of truth for any AI assistant, developer, or collaborator working on Benedix.co. It describes the product goal, architectural decisions, current infrastructure, implementation direction, and constraints. Read this file before proposing or making changes.
>
> **Last updated:** 2026-12-02  
> **Repository:** https://github.com/Julian-i871/benedix.co

## 1. Project vision

Benedix.co is intended to become a personal digital ecosystem: one central, coherent home for projects, tools, workflows, administration, and files.

The public homepage at `benedix.co` is the front door to the ecosystem. Individual functional areas may live on dedicated subdomains and be deployed independently, while sharing one code repository and a consistent design language.

The product should be:
- Modular: applications and components should be separable and independently maintainable.
- Extensible: new areas and services should be addable without redesigning the whole system.
- Consistent: all public and private areas should share the Benedix visual identity and reusable UI patterns.
- Secure: private applications must be protected by explicit access controls; obscurity is never security.
- Maintainable: architecture and decisions should be documented so another developer or AI can continue without relying on chat history.
- Pragmatic: do not introduce a database, backend, framework, or infrastructure before there is a concrete need.

The public brand direction currently uses a dark navy/blue foundation, white typography, and red accents. Existing approved brand assets are in `assets/brand/`. Preserve these assets unless a design change is explicitly requested.

## 2. Product language and localization

**Current language: English across the entire product.** All public pages, private dashboards, authentication screens, labels, messages, documentation intended for users, and newly added interface copy must be written in English. Do not add mixed-language UI.

**Future requirement:** add a language switch between English and German. This is intentionally deferred. Until localization is implemented, English is the sole supported interface language. When implemented, use a consistent translation mechanism rather than duplicating pages, and persist the user's language preference where appropriate.

## 3. Confirmed architecture decisions

These are the decisions explicitly established for the project:

| Area | Decision |
|---|---|
| Hosting / platform | Cloudflare |
| Database | Later; no database is required for the initial website |
| Source control | One GitHub monorepo |
| Repository | `Julian-i871/benedix.co` |
| Production branch | `main` |
| Public entry point | `benedix.co` |
| Deployment principle | Keep the existing live site working while migrating incrementally |

Do not silently replace these decisions. If a change seems beneficial, explain the trade-offs and ask before treating it as approved.

## 4. Product and domain model

The following subdomains are the current working proposal, not yet all provisioned or necessarily final:

| Hostname | Intended purpose | Status |
|---|---|---|
| `benedix.co` | Public homepage / ecosystem entry point | Live |
| `app.benedix.co` | Personal workspace and applications | Planned |
| `admin.benedix.co` | Administration and management interfaces | Planned |
| `files.benedix.co` | Documents and file library | Planned |
| `api.benedix.co` | Shared API/backend endpoint | Possible future addition |

The homepage should explain the ecosystem and provide a clear selection/navigation point for the different areas. Private areas should not be advertised as operational until they are implemented and access-protected.

The names and boundaries can be revisited before creating production DNS records or Cloudflare applications.

## 5. Current GitHub repository

Repository: `https://github.com/Julian-i871/benedix.co`  
Default branch: `main`  
Visibility: public

The repository currently contains:
- `index.html`: existing public homepage, implemented in plain HTML/CSS with a small inline script.
- `_headers`: Cloudflare Pages response headers.
- `assets/brand/`: approved logo variants, favicon, and Apple touch icon.
- `apps/app/`: placeholder application area.
- `apps/admin/`: placeholder administration area.
- `apps/files/`: placeholder files area.
- `platform/README.md`: initial Cloudflare/domain/access architecture notes.
- `README.md`: repository overview and deployment notes.

The current homepage is a responsive single-page site with hero, ecosystem cards, about, and contact sections. It uses the Benedix dark navy, blue, white, and red visual palette. It is not yet a component-based framework application.

Do not delete or overwrite the existing homepage, brand assets, or placeholders as part of a migration without first checking their current state and preserving the working production deployment.

## 6. Current Cloudflare state (verified 2026-12-02)

Cloudflare account has an active zone for `benedix.co`.

### Existing Pages project

| Setting | Current value |
|---|---|
| Pages project | `benedix-co` |
| Production domain | `benedix.co` |
| Pages hostname | `benedix-co.pages.dev` |
| GitHub repository | `Julian-i871/benedix.co` |
| Production branch | `main` |
| Root directory | `/` |
| Build command | Empty (static site) |
| Output directory | `/` |
| Latest checked deployment | Successful |

The apex DNS record is a proxied CNAME to `benedix-co.pages.dev`.

At the time of verification, no DNS records for the proposed `app`, `admin`, `files`, or `api` hostnames were present. No separate Pages projects for those areas were present. The Cloudflare Workers scripts listing was empty. There was one existing Cloudflare Access application associated with a Worker; it is not proof that the proposed application subdomains are protected.

**Important deployment constraint:** the existing Pages project currently builds from the repository root. If the monorepo is reorganized, update the Pages build configuration deliberately and test a preview deployment before changing production. Do not move the homepage into a subdirectory without updating the Pages root/output settings.

## 7. Recommended implementation direction (proposals, not all approved)

The following is the proposed technical direction from the implementation planning discussion. Treat it as a recommendation awaiting confirmation where a specific framework or library has not been explicitly approved.

### Monorepo tooling
- pnpm workspaces for package management.
- Turborepo for task orchestration and caching.
- TypeScript for application code.
- Shared root TypeScript and lint/format configuration.

### Public website
- Proposed: Astro for the public homepage.
- Migrate the current plain HTML site incrementally into reusable components.
- Preserve the existing visual design and brand assets.
- Keep the site static unless a real dynamic requirement appears.
- Continue using Cloudflare Pages initially; consider Workers only if deployment/runtime requirements justify it.

### Private applications
- Proposed: React Router Framework Mode for application interfaces.
- Separate app roots and deployment units for workspace, administration, and files.
- Share UI components, design tokens, types, and validation packages from the monorepo.

### Backend
- Proposed: Cloudflare Workers for server-side endpoints.
- Hono is a possible lightweight API framework.
- Keep backend responsibilities centralized where sensible, rather than creating unnecessary separate APIs for every subdomain.
- Add secrets and environment-specific configuration through Cloudflare, never commit credentials.

### Database and storage — defer until needed
- No database in the initial implementation.
- When persistence is required, evaluate PostgreSQL with Drizzle ORM; Cloudflare Hyperdrive may be used for connectivity.
- Evaluate Cloudflare R2 for object/file storage when the files application needs uploads.
- Do not provision database or storage resources merely to complete the initial website.

### Shared UI
- Proposed: Tailwind CSS and shadcn/ui, subject to confirmation.
- A shared `packages/ui` package should own reusable components and design tokens.
- Support dark and light themes while retaining the established Benedix brand palette.

## 8. Proposed target monorepo layout

This is the intended direction, not the current repository structure. Migrate in small, verifiable steps.

```text
benedix.co/
├── apps/
│   ├── website/       # public Astro website
│   ├── platform/      # private workspace application
│   ├── admin/         # administration application
│   ├── files/         # documents / file library
│   └── api/           # shared Cloudflare Worker API, when needed
├── packages/
│   ├── ui/            # shared design system and components
│   ├── config/        # shared tooling configuration
│   ├── types/         # shared TypeScript types
│   ├── validation/    # shared validation schemas
│   ├── auth/          # shared auth integration, when needed
│   └── database/      # database schema/client, when needed
├── assets/
│   └── brand/
├── infrastructure/
│   └── cloudflare/
├── docs/
│   └── architecture/
├── .github/
│   └── workflows/
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
├── tsconfig.base.json
└── README.md
```

Do not create empty, non-functional application packages just to match this diagram. Add each app/package when its implementation begins.

## 9. Deployment and Git workflow

Recommended workflow:
1. Create a feature branch for a focused change.
2. Open a pull request into `develop` (once that branch is established).
3. Run formatting, linting, type checks, tests, and production builds.
4. Use Cloudflare preview deployments to validate changes.
5. Merge approved work into `main`.
6. Deploy production from `main`.

The existing `main` branch and live deployment must remain stable during initial setup. Establish branch protection and CI gradually; do not assume these are already configured.

For monorepo efficiency, configure path-aware CI/deployments later so a change to one app does not unnecessarily rebuild or deploy unrelated applications.

## 10. Security and access requirements

- The public apex domain `benedix.co` must remain publicly accessible.
- Every private application hostname must have its own deliberate Cloudflare Access application and explicit allow policy (or a carefully designed equivalent policy).
- Never rely on obscure URLs, frontend-only checks, or hidden navigation as access control.
- Consider alternate origin hostnames such as `*.pages.dev`; prevent them from bypassing the Access gate.
- Do not publish a private custom hostname before the origin is deployed and access protection is tested.
- Keep API tokens, secrets, credentials, and private user data out of Git.
- Apply authorization checks on backend resources as well as at the edge; Cloudflare Access alone does not replace application-level authorization where data/API permissions require it.

## 11. Implementation roadmap

Work in this order:

### Phase 1 — Establish the monorepo foundation
- Inspect current repository and branch state.
- Create a development branch.
- Add pnpm workspace and Turborepo configuration.
- Add shared TypeScript/tooling configuration.
- Preserve the existing homepage and brand assets.
- Document the migration and deployment rollback approach.

### Phase 2 — Modularize the public website
- Create the website app (Astro is the current proposal).
- Rebuild the current homepage using reusable components.
- Preserve content, design direction, responsive behavior, metadata, and brand assets.
- Test locally and through a Cloudflare preview deployment.

### Phase 3 — Move the Pages build to the monorepo app
- Update the existing `benedix-co` Pages project to build from the website app.
- Set the correct build command and output directory.
- Verify preview deployments first.
- Only then deploy to production.
- Verify apex domain, assets, headers, mobile layout, and rollback.

### Phase 4 — Shared design system
- Establish design tokens, typography, spacing, themes, and reusable UI components.
- Ensure future private apps share the same visual language.

### Phase 5 — First private workspace
- Implement the workspace app.
- Decide the final hostname.
- Deploy the origin.
- Configure and test Cloudflare Access and alternate-origin protection before public DNS exposure.

### Phase 6 — Backend and persistence when justified
- Add API endpoints and authentication/authorization.
- Add database only when a concrete feature needs persistent structured data.
- Add object storage only when file workflows require it.

### Phase 7 — Admin and files applications
- Build these only when their requirements are clear.
- Reuse shared packages and backend services.
- Apply separate access policies and test permissions.

## 12. Working principles for AI assistants and developers

When continuing this project:
1. Read this document and the current repository state before changing anything.
2. Distinguish confirmed decisions, current facts, and proposals. Do not present a proposal as an approved decision.
3. Inspect the relevant files and Cloudflare configuration before assuming their current state.
4. Prefer small, reversible commits over broad rewrites.
5. Preserve the live site and approved brand assets.
6. Do not create DNS records, production subdomains, Access applications, paid resources, databases, or other infrastructure without checking the requirements and obtaining confirmation where the change has external or security impact.
7. Never expose secrets in source code, commits, logs, or documentation.
8. Update this document whenever an architectural decision is explicitly changed or a significant infrastructure state changes.
9. When implementation is complete, report exactly what changed, which commit/branch was used, what was tested, and what remains outstanding.

## 13. Current next action

The next recommended task is **Phase 1: establish the monorepo foundation on a development branch**, without changing the production homepage or Cloudflare Pages configuration yet.

Before implementing, inspect the current repository again and verify whether any work has been added since this document was last updated.


## 14. Approved hybrid platform architecture (2026-12-02)

The user selected a **hybrid application architecture**. This decision supersedes earlier proposals that treated `app.benedix.co`, `admin.benedix.co`, and `files.benedix.co` as a fixed three-subdomain target.

Approved direction:
- One central identity/authentication service.
- One authenticated platform shell at the existing `home.benedix.co`.
- Small platform capabilities (including current admin user-management routes) remain integrated in the shell.
- Larger applications may be deployed independently on dedicated subdomains when justified.
- All applications reuse central identity, shared design conventions, and API contracts.
- One GitHub monorepo, with independent app deployments where needed.

Verified current domains/services:
- `benedix.co`: public Cloudflare Pages homepage.
- `home.benedix.co`: authenticated platform dashboard served by Worker `benedix-platform-auth`.
- `auth.benedix.co`: authentication API served by the same Worker.
- D1 database `benedix-platform-auth` is bound as `DB`.
- Worker secret binding: `ADMIN_BOOTSTRAP_TOKEN`.
- Admin pages: `/admin-user-creation` and `/admin-user-overview` on `home.benedix.co`.

Future subdomains such as `files.benedix.co` and `projects.benedix.co` are examples only. Do not provision them until the corresponding application requirements, access model, and deployment are ready. A separate `admin.benedix.co` is not required by default.

See [docs/architecture/PLATFORM_ARCHITECTURE.md](docs/architecture/PLATFORM_ARCHITECTURE.md) for the full architecture, trust boundaries, data strategy, target repository layout, and implementation sequence.

This decision does not authorize changes to production DNS, Access policies, email records, database resources, or current deployments. Preserve the live platform while implementing incrementally.
