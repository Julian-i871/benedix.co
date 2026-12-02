# Benedix.co platform

The approved architecture is hybrid: a central identity service and authenticated platform shell, with applications that can either be integrated into the shell or independently deployed.

Read [the platform architecture](../docs/architecture/PLATFORM_ARCHITECTURE.md) for the target design, current-versus-planned infrastructure, security boundaries, and implementation sequence.

## Current production services

| Hostname | Responsibility | Implementation |
|---|---|---|
| `benedix.co` | Public homepage and sign-in entry | Cloudflare Pages project `benedix-co` |
| `home.benedix.co` | Authenticated dashboard and integrated platform routes | Worker `benedix-platform-auth` |
| `auth.benedix.co` | Login, logout, session and user API | Same Worker `benedix-platform-auth` |

The Worker uses the existing D1 database `benedix-platform-auth` through binding `DB` and the Cloudflare secret `ADMIN_BOOTSTRAP_TOKEN`.

## Platform boundaries

- Identity is centralized. Applications must not maintain separate passwords or independent user directories.
- The platform shell owns app discovery, shared navigation, account context, and integrated features such as user administration.
- Independent applications own their domain-specific workflows, APIs, data model, tests, and release lifecycle.
- Protected operations must validate identity and authorization server-side.
- Current admin pages remain integrated at `/admin-user-creation` and `/admin-user-overview` on `home.benedix.co`.

## Future application hostnames

Names such as `files.benedix.co` and `projects.benedix.co` are examples only. Create a hostname only when the application is ready, its access policy is defined, and its deployment has been tested. A separate `admin.benedix.co` is not required by default.

## Operational constraints

- Preserve the live public Pages project and current authentication Worker.
- Do not modify email DNS records, MX/SPF/DKIM, EmailWorker, or inbox routing as part of platform work.
- Do not provision production DNS, Cloudflare Access apps, databases, buckets, or paid resources without a concrete feature requirement and an explicit deployment plan.
- Review cookie scope, CORS, CSRF, alternate origin hostnames, and server-side authorization before onboarding each independent app.
- Never commit credentials, API tokens, passwords, or session secrets.
