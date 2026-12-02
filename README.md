# Benedix.co

A lightweight, responsive personal landing page built with plain HTML and CSS. No framework, package manager or build step is required.

## Project structure

- `index.html` — the website
- `_headers` — security-related HTTP response headers for Cloudflare Pages
- `README.md` — project and deployment notes

## Deploy with Cloudflare Pages

1. Open the Cloudflare dashboard.
2. Go to **Workers & Pages** and choose **Create application**.
3. Select **Pages** and connect the GitHub account containing this repository.
4. Select the `benedix.co` repository and the `main` production branch.
5. Choose **None** as the framework preset.
6. Leave the build command empty.
7. Set the build output directory to `/` (the repository root).
8. Deploy.

After the first deployment, open the Pages project settings and add `benedix.co` as a custom domain. Cloudflare will guide you through the required DNS configuration.

## Continuous deployment

The Cloudflare Pages project is connected to this GitHub repository. Commits pushed to the `main` branch are intended to trigger a new production deployment automatically. Pull requests and other branches can generate preview deployments, depending on the Pages branch settings.

Because this site is plain HTML and CSS, no build command is needed; the repository root is the output directory.

## Before launch

- Confirm that `hello@benedix.co` exists or change the email address in `index.html`.
- Replace the placeholder copy with final personal information.
- Add project-specific links when those pages are ready.
- Test the site on mobile and desktop.

## Local preview

Open `index.html` directly in a browser. There is no build step.
