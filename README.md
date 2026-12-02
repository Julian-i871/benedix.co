# Benedix.co

Benedix.co is the public entry point to a modular personal digital ecosystem. The repository is a pnpm/Turborepo monorepo. The public portal is built with Astro and deployed as a static site on Cloudflare Pages.

## Start here

Read [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) before making architectural or infrastructure changes. It is the portable source of truth for product intent, architecture, security requirements, and current deployment state.

## Repository structure

```text
.
├── apps/
│   └── website/                 # Public Astro portal
│       └── src/
│           ├── components/      # Header, portal navigation, footer
│           ├── data/            # Data-driven portal destinations
│           ├── pages/           # Astro routes
│           └── styles/          # Global design tokens and responsive styles
├── assets/
│   └── brand/                   # Approved Benedix logos and icons
├── platform/                    # Cloudflare and domain architecture notes
├── packages/                    # Shared packages added when needed
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
└── PROJECT_CONTEXT.md
```

## Technology

- Astro for the static public website.
- TypeScript for typed application data and future application code.
- pnpm workspaces for monorepo package management.
- Turborepo for build orchestration and caching.
- Cloudflare Pages for static hosting.

Tailwind CSS and shadcn/ui remain optional proposals for future shared application UI. The initial portal uses a small token-based CSS layer because its requirements are intentionally simple. Do not add framework dependencies without a concrete use case.

## Local development

Requirements: Node.js 22 or later and pnpm 10.

```bash
pnpm install
pnpm --filter @benedix/website dev
```

Build and validate:

```bash
pnpm build
pnpm --filter @benedix/website typecheck
pnpm format:check
```

The Astro site is in `apps/website`. Its static output is generated in `apps/website/dist`.

## Portal destinations

Destinations are configured in `apps/website/src/data/portal.ts`. Add an entry there to extend the portal. Set its status to `available` only after the destination has been deployed and its access controls have been tested. Planned destinations are rendered as non-interactive items to avoid links to unprovisioned hostnames.

Current proposed destinations:

- `app.benedix.co` — Workspace
- `admin.benedix.co` — Administration
- `files.benedix.co` — Files & Library

## Themes and responsive behavior

The public portal follows the operating system's `prefers-color-scheme` setting. Theme colors are defined as CSS custom properties in `apps/website/src/styles/global.css`. The layout adapts to narrow screens, tablet/desktop widths, landscape orientation, and reduced-motion preferences.

## Cloudflare deployment

The production Pages project currently serves the repository root from `main`. The Astro migration is developed on `feature/portal-rebuild`. Do not change the production Pages root directory until a preview build has succeeded and the deployment settings have been checked. The intended Astro build output directory is `apps/website/dist`.

Private subdomains must be protected by Cloudflare Access with explicit allow policies. The public apex domain must remain public. Protect or disable alternate `.pages.dev` origins so they cannot bypass access controls.
