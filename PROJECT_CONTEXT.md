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

## 2. Confirmed architecture decisions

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

## 3. Product and domain model

The following subdomains are the current working proposal, not yet all provisioned or necessarily final:

| Hostname | Intended purpose | Status |
|---|---|---|
| `benedix.co` | Public homepage / ecosystem entry point | Live |
| `app.benedix.co` | Personal workspace and applications | Planned |
| `admin.benedix.co` | Administration and management interfaces | Planned |
| `files.benedix.co` | Documents and file library | Planned |
| `api.benedix.co` | Shared API/backend endpoint | Possible future addition |

The public homepage is intentionally minimal and follows the user's visual reference: one large, centered, high-resolution Benedix emblem at the top; the lowercase word `benedix` centered immediately beneath it; a centered destination-selection list; a centered `Settings` label below the list; and a horizontal divider with an otherwise empty lower area reserved for future additions. Do not add marketing copy, a hero paragraph, a top-left brand/header, a top-right gear, copyright text, or footer slogan. The high-resolution light logo (`logo-light-1.2k.svg`) is used on a pure white page background; the high-resolution dark logo (`logo-dark-2k.svg`) is used on a `#040b16` page background so the square SVG canvas blends into the page without a visible box. Private areas must remain visibly planned and non-clickable until implemented and access-protected.

The names and boundaries can be revisited before creating production DNS records or Cloudflare applications.

## 4. Current GitHub repository

Repository: `https://github.com/Julian-i871/benedix.co`  
Default branch: `main`  
Visibility: public

The rebuild branch now contains the Astro app in `apps/website`, the pnpm/Turborepo workspace configuration, the approved `assets/brand/` files, GitHub Actions validation, and this project context. The legacy root `index.html` and `_headers` are still retained on the branch as well as on `main`; Astro deploys from its own `apps/website/dist` output. The production branch remains the rollback point.

## 5. Current Cloudflare state (verified 2026-12-02)

Cloudflare account has an active zone for `benedix.co`.

### Existing production Pages project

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

### Separate Astro preview Pages project

| Setting | Current value |
|---|---|
| Pages project | `benedix-portal-preview` |
| Pages hostname | `benedix-portal-preview.pages.dev` |
| GitHub repository | `Julian-i871/benedix.co` |
| Production branch | `feature/portal-rebuild` |
| Root directory | `apps/website` |
| Build command | `pnpm install --no-frozen-lockfile && pnpm build` |
| Output directory | `dist` |
| Latest checked deployment | Successful; deployment `10d83bfe` |
| Preview URL | `https://10d83bfe.benedix-portal-preview.pages.dev` |

The apex DNS record is a proxied CNAME to `benedix-co.pages.dev`.

At the time of verification, no DNS records for the proposed `app`, `admin`, `files`, or `api` hostnames were present. No separate Pages projects for those areas were present. The Cloudflare Workers scripts listing was empty. There was one existing Cloudflare Access application associated with a Worker; it is not proof that the proposed application subdomains are protected.

**Important deployment constraint:** the existing Pages project currently builds from the repository root. If the monorepo is reorganized, update the Pages build configuration deliberately and test a preview deployment before changing production. Do not move the homepage into a subdirectory without updating the Pages root/output settings.

## 6. Technical direction and decision status

This section distinguishes selected technologies for the current public portal from proposals for future applications. Do not treat future proposals as approved until requirements are known.

### Monorepo tooling — selected for the initial foundation
- pnpm workspaces for package management.
- Turborepo for task orchestration and caching.
- TypeScript for application code.
- Shared root TypeScript configuration and Prettier configuration.

### Public website — selected
- Astro is the selected framework for the public homepage.
- Use Astro components and typed TypeScript data for modular page composition.
- Keep the site statically generated; do not add a server runtime without a concrete requirement.
- Use CSS custom properties as the initial design-token layer, with automatic light/dark theme selection via `prefers-color-scheme`.
- Preserve the approved Benedix logo assets and brand palette.
- Continue using Cloudflare Pages; the production project root must only change after a successful preview deployment.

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
- Tailwind CSS and shadcn/ui remain optional proposals; they are not installed in the initial Astro portal.
- The initial public portal uses a small CSS design-token layer because its component surface is deliberately small.
- When private applications begin, evaluate a shared `packages/ui` package for reusable components and design tokens.
- All areas must support light and dark themes while retaining the Benedix brand palette.

## 7. Proposed target monorepo layout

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

## 8. Deployment and Git workflow

Current migration workflow:
1. Make focused changes on `feature/portal-rebuild`.
2. Keep the legacy production project on `main` unchanged.
3. Validate with GitHub Actions and the separate `benedix-portal-preview` Pages project.
4. Review visual behavior on mobile, tablet, and desktop in both color schemes.
5. Only after approval, change the production Pages build configuration and merge the rebuild into `main`.

The existing `main` branch and live deployment must remain stable during initial setup. Establish branch protection and CI gradually; do not assume these are already configured.

For monorepo efficiency, configure path-aware CI/deployments later so a change to one app does not unnecessarily rebuild or deploy unrelated applications.

## 9. Security and access requirements

- The public apex domain `benedix.co` must remain publicly accessible.
- Every private application hostname must have its own deliberate Cloudflare Access application and explicit allow policy (or a carefully designed equivalent policy).
- Never rely on obscure URLs, frontend-only checks, or hidden navigation as access control.
- Consider alternate origin hostnames such as `*.pages.dev`; prevent them from bypassing the Access gate.
- Do not publish a private custom hostname before the origin is deployed and access protection is tested.
- Keep API tokens, secrets, credentials, and private user data out of Git.
- Apply authorization checks on backend resources as well as at the edge; Cloudflare Access alone does not replace application-level authorization where data/API permissions require it.

## 10. Implementation roadmap

Work in this order:

### Phase 1 — Establish the monorepo foundation
- [x] Inspect current repository and branch state.
- [x] Create `feature/portal-rebuild` from `main`.
- [x] Add pnpm workspace and Turborepo configuration.
- [x] Add shared TypeScript and Prettier configuration.
- [x] Preserve the existing production homepage and brand assets on `main`.
- [x] Document the migration and deployment rollback approach.
- [ ] Generate and commit the pnpm lockfile after a successful dependency install.

### Phase 2 — Modularize the public website
- [x] Create the Astro website app in `apps/website`.
- [x] Build reusable header, portal navigation, and footer components.
- [x] Add a typed, data-driven registry for portal destinations.
- [x] Implement system-preference light/dark themes and responsive layouts.
- [x] Use the approved Benedix brand assets.
- [x] Validate the production build and type checks through GitHub Actions (run 12 succeeded on 2026-12-02).
- [ ] Review the site on mobile, tablet, and desktop in both orientations and both color schemes.
- [x] Deploy the Astro app to a separate Cloudflare Pages preview project (deployment `10d83bfe` succeeded on 2026-12-02).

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

## 11. Working principles for AI assistants and developers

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

## 12. Current implementation status

The previous plain HTML homepage remains on `main` as the production rollback point. The rebuild is in `feature/portal-rebuild` and is the active development line, with draft PR #1 targeting `main`. The public website is implemented in `apps/website` using Astro, TypeScript, pnpm workspaces, and Turborepo. A separate Cloudflare Pages project `benedix-portal-preview` deploys this branch from `apps/website` to `dist`; the production Pages project `benedix-co` and the `benedix.co` domain remain unchanged.

Implemented on the rebuild branch:
- Astro static-site application scaffold.
- Reusable `BrandIdentity` and `PortalNavigation` components. The former top header and footer components have been removed because they no longer match the approved minimal layout.
- Central typed portal registry in `apps/website/src/data/portal.ts`.
- Responsive portal layout and system-preference light/dark themes.
- Large, centered, high-resolution logo with theme-matched page background and lowercase `benedix` wordmark.
- Centered `Settings` label, divider, and reserved empty lower area; no top header or copyright/footer.
- Planned destinations are displayed but not clickable until their services are deployed.
- GitHub Actions workflow for build and Astro type validation; run 12 completed successfully on 2026-12-02.
- Separate Cloudflare Pages preview project configured for `apps/website`.
- Successful Cloudflare Astro build and deployment `10d83bfe`; its deployment manifest confirms `/index.html`, the generated CSS, and all expected `/brand/*` assets were published.

Not yet verified:
- Visual QA in an actual browser on iPhone, iPad, and desktop, including light/dark modes and portrait/landscape.
- A committed `pnpm-lock.yaml` for reproducible frozen installs.
- Final production migration; `benedix.co` still serves the existing `main` branch deployment.

The production Cloudflare Pages configuration and `main` branch have not been changed. Do not delete the old root homepage or change the production Pages build root until the Astro preview has been built and reviewed successfully.

The immediate next task is visual QA of the updated portal layout at the latest successful deployment URL, checking logo/background blending and spacing on mobile/tablet/desktop in both color schemes. Do not change the production Pages project or merge PR #1 until visual QA and the lockfile work are complete.
