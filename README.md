# Benedix.co

A lightweight, responsive personal landing page built with plain HTML and CSS. No framework, package manager or build step is required for the public homepage.

## Project context

**Start here:** [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md)

This document is the portable source of truth for Benedix.co's vision, confirmed architecture decisions, current GitHub and Cloudflare state, proposed technical direction, security requirements, and implementation roadmap. Read it before making changes.

## Repository structure

- `index.html` — public homepage at `benedix.co`
- `_headers` — security-related HTTP response headers for Cloudflare Pages
- `platform/README.md` — Cloudflare, DNS, Access and deployment architecture
- `apps/app/` — placeholder for the private application area
- `apps/admin/` — placeholder for the private administration area
- `apps/files/` — placeholder for the private documents/files area
- `assets/brand/` — approved Benedix brand assets
- `PROJECT_CONTEXT.md` — portable project brief and technical source of truth
- `README.md` — repository and deployment notes

## Domain architecture

- `benedix.co` — public homepage, no login.
- `app.benedix.co` — planned private application area.
- `admin.benedix.co` — planned private administration area.
- `files.benedix.co` — planned private files area.

The subdomain names are proposed placeholders and can be changed before provisioning.

## Cloudflare Pages

The existing `benedix-co` Pages project remains connected to this repository's `main` branch and deploys from the repository root (`/`). This serves the public homepage.

The longer-term monorepo plan is to migrate the homepage into an application directory while preserving the existing production deployment. Do not change the Pages root/output configuration until a preview deployment has been verified. See [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) for the implementation sequence.

## Cloudflare Access

The private hostnames must each be protected by a Cloudflare Access self-hosted application with an explicit allow policy. The public apex domain `benedix.co` must remain outside the protected applications.

Also protect or disable alternate origin hostnames (including each Pages `.pages.dev` hostname) to prevent bypassing the custom-domain Access gate. Do not treat unlinked or obscure URLs as access control.

Cloudflare DNS records and Access applications for the planned subdomains are not provisioned by the repository scaffold yet. They require confirmation of the final subdomain names and the identities permitted to sign in.

## Before launch

- Confirm that `hello@benedix.co` exists or change the email address in `index.html`.
- Replace placeholder copy with final personal information.
- Implement each private application before enabling its production hostname.
- Configure and test Cloudflare Access, including the Pages origin hostname.
- Test the site on mobile and desktop.

## Local preview

Open `index.html` directly in a browser. There is no build step for the current public homepage.
