# Benedix.co platform architecture

## Domain model

- `benedix.co` — public landing page; no Cloudflare Access login.
- `app.benedix.co` — private application area.
- `admin.benedix.co` — private administration area.
- `files.benedix.co` — private documents and file area.

The three subdomains above are proposed placeholders. Confirm their final names and purpose before provisioning production hostnames.

## Hosting model

The public homepage remains on the existing Cloudflare Pages project `benedix-co`, connected to the repository root and the GitHub `main` branch.

Each private area should be deployed as its own Cloudflare Pages project, connected to this same repository with its own root directory:

| Hostname | Pages project | Repository root |
|---|---|---|
| app.benedix.co | benedix-app | apps/app |
| admin.benedix.co | benedix-admin | apps/admin |
| files.benedix.co | benedix-files | apps/files |

This keeps deployments and future application code independent while retaining one monorepo.

## Access and DNS

Each private custom hostname must have its own Cloudflare Access self-hosted application and an explicit allow policy for approved identities. The apex hostname `benedix.co` must not be included in a protected wildcard.

Do not publish a private hostname until:
1. its origin Pages project exists and has a successful deployment;
2. its Access application and allow policy are active;
3. the corresponding Pages `.pages.dev` hostname is also considered, so it cannot be used to bypass the custom-domain Access gate.

DNS records and Access applications are intentionally not provisioned by this scaffold. They depend on the final hostname list, the applications' deployment state, and the identity/email addresses that should be allowed.

## Deployment conventions

- `main` is the production branch.
- The root Pages project deploys from `/`.
- Private Pages projects deploy from their respective `apps/<name>` directories.
- Keep credentials, API tokens, and private user data out of Git.
