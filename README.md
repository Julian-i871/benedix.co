# Benedix.co

A lightweight, responsive personal landing page built with plain HTML and CSS. No framework, package manager or build step is required for the public homepage.

## Repository structure

- `index.html` — public homepage at `benedix.co`
- `_headers` — security-related HTTP response headers for Cloudflare Pages
- `platform/README.md` — Cloudflare, DNS, Access and deployment architecture
- `apps/app/` — placeholder for the private application area
- `apps/admin/` — placeholder for the private administration area
- `apps/files/` — placeholder for the private documents/files area
- `README.md` — project and deployment notes

## Domain architecture

- `benedix.co` — public homepage, no login.
- `app.benedix.co` — planned private application area.
- `admin.benedix.co` — planned private administration area.
- `files.benedix.co` — planned private files area.

The subdomain names are proposed placeholders and can be changed before provisioning.

## Cloudflare Pages

The existing `benedix-co` Pages project remains connected to this repository's `main` branch and deploys from the repository root (`/`). This serves the public homepage.

Each private area is designed to become a separate Pages project connected to the same GitHub repository, using its own root directory:

| Pages project | Root directory | Custom hostname |
|---|---|---|
| `benedix-app` | `apps/app` | `app.benedix.co` |
| `benedix-admin` | `apps/admin` | `admin.benedix.co` |
| `benedix-files` | `apps/files` | `files.benedix.co` |

See [platform architecture](platform/README.md) for the security and provisioning sequence.

## Cloudflare Access

The private hostnames must each be protected by a Cloudflare Access self-hosted application with an explicit allow policy. The public apex domain `benedix.co` must remain outside the protected applications.

Also protect or disable alternate origin hostnames (including each Pages `.pages.dev` hostname) to prevent bypassing the custom-domain Access gate. Do not treat unlinked or obscure URLs as access control.

Cloudflare DNS records and Access applications are not provisioned by the repository scaffold yet. They require confirmation of the final subdomain names and the email identities permitted to sign in.

## Before launch

- Confirm that `hello@benedix.co` exists or change the email address in `index.html`.
- Replace placeholder copy with final personal information.
- Implement each private application before enabling its production hostname.
- Configure and test Cloudflare Access, including the Pages origin hostname.
- Test the site on mobile and desktop.

## Local preview

Open `index.html` directly in a browser. There is no build step for the public homepage.
