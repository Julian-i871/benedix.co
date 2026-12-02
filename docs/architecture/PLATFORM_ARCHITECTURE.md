# Benedix.co — Hybrid Platform Architecture

**Status:** Approved target architecture  
**Decision date:** 2026-12-02

## 1. Decision

Benedix.co uses a **hybrid application architecture**:
- One central identity and authentication service.
- One authenticated platform shell for navigation, account context, app discovery, and shared platform functions.
- Smaller capabilities may run inside the platform.
- Larger applications may be deployed independently on dedicated subdomains when an independent lifecycle or security boundary is useful.
- All applications reuse central identity, shared design conventions, and common API contracts.
- One GitHub monorepo contains the source; each independent app may have its own deployment lifecycle.

Do not create empty services, databases, subdomains, or packages before a real feature requires them.

## 2. Current production domains

| Hostname | Responsibility | Current implementation |
|---|---|---|
| `benedix.co` | Public landing page and sign-in entry | Cloudflare Pages project `benedix-co` |
| `home.benedix.co` | Authenticated platform home/dashboard | Cloudflare Worker `benedix-platform-auth` |
| `auth.benedix.co` | Authentication and account API | Same Worker, routes under `/api/*` |

The public homepage remains public. The platform home and auth API are separate responsibilities even though the current `home` and `auth` hostnames use the same Worker.

## 3. Integrated versus independent applications

**Integrated capabilities** remain within `home.benedix.co` when they are platform-level or relatively small:
- Account profile and preferences.
- App launcher and app catalogue.
- User administration.
- Platform notifications and simple dashboard widgets.

The current admin routes `/admin-user-creation` and `/admin-user-overview` remain integrated. A separate `admin.benedix.co` is not required by default.

**Independent applications** receive their own subdomain only when justified by their complexity, deployment cadence, or security boundary. Examples:
- `files.benedix.co` — file library and document workflows.
- `projects.benedix.co` — project and task management.

These hostnames are examples, not provisioned DNS records or final commitments. Each application owns its domain-specific UI, workflows, API logic, data model, tests, and release lifecycle.

## 4. Logical architecture

```mermaid
flowchart TD
    Visitor[Visitor] --> Public[benedix.co<br/>Public website]
    Public --> SignIn[Sign-in]
    SignIn --> Identity[auth.benedix.co<br/>Identity and session API]
    Identity --> DB[(D1<br/>Users and sessions)]
    Identity --> Home[home.benedix.co<br/>Platform shell]
    Home --> Integrated[Integrated platform features]
    Home --> Files[files.benedix.co<br/>Future independent app]
    Home --> Projects[projects.benedix.co<br/>Future independent app]
    Files --> Identity
    Projects --> Identity
    Home --> Shared[Shared UI and contracts]
    Files --> Shared
    Projects --> Shared
```

This is a logical target diagram, not a claim that future app hostnames or services are deployed.

## 5. Service responsibilities

### Public website — `benedix.co`
- Public brand, product introduction, and sign-in entry.
- No private application data.
- Keep the existing Pages project stable.
- Preserve approved brand assets and system light/dark preference.

### Identity service — `auth.benedix.co`
- Authenticate users and manage sessions.
- Provide authoritative identity and role information.
- Handle account lifecycle operations available to administrators.
- Enforce authorization at API boundaries.
- Store secrets in Cloudflare Worker secrets, never Git.
- No per-app password stores.

Current implementation: Worker `benedix-platform-auth`, D1 binding `DB`, database `benedix-platform-auth`, secret `ADMIN_BOOTSTRAP_TOKEN`. Existing routes include `/api/login`, `/api/logout`, `/api/me`, `/api/users`, and one-time `/api/bootstrap`.

### Platform shell — `home.benedix.co`
- Authenticated landing page after sign-in.
- App launcher, navigation, account context.
- Personal Apps and Family Apps spaces.
- Integrated platform functions such as user administration.
- Shared layout, header, theme behavior, and common UI states.

The shell launches and connects applications; it should not absorb every app's domain logic.

### Independent applications
Each app owns its domain workflows, API logic where needed, data model/migrations, tests, release lifecycle, and application-level authorization. It integrates with central identity and shared UI contracts. Client-supplied identity or role state is never sufficient authorization.

## 6. Authentication and security

The current model uses one Benedix account per person, email/password, administrator-created accounts, and roles such as `admin` and `user`. Public self-registration remains disabled.

The current Worker issues a Secure, HttpOnly, SameSite=Lax session cookie scoped to `.benedix.co` for cross-subdomain login continuity. This is the current compatibility mechanism, not a blanket trust decision for every future subdomain.

Before onboarding an independent app:
1. Treat each subdomain origin as part of the trusted application surface.
2. Configure edge access protection for private app hostnames where appropriate.
3. Validate session and authorization server-side on every protected API/data operation.
4. Review cookie scope, CSRF protections, CORS allowlists, and cross-origin requests.
5. Never expose session tokens to JavaScript or localStorage.
6. Prevent provider hostnames such as Pages/Workers origin URLs from bypassing intended access controls.

If an app has a different trust level or third-party exposure, introduce an explicit token/session exchange or host-scoped session design instead of automatically sharing the broad domain cookie.

Authorization has multiple layers:
- Edge access: additional gate for private hostnames where suitable.
- Application authentication: validate Benedix session or trusted identity assertion.
- Application authorization: enforce role, ownership, and resource permissions in backend handlers.
- Data isolation: scope queries to the authenticated user, family, or authorized role.

Cloudflare Access does not replace application-level authorization. Frontend route guards are not security controls.

## 7. Shared design system and contracts

Extract shared packages when at least two real apps need them:
- `packages/ui`: Benedix design tokens, components, icons, layout primitives.
- `packages/auth-client`: client/server helpers for the identity service; no secrets.
- `packages/contracts`: API request/response types and shared domain contracts.
- `packages/config`: shared tooling configuration when a workspace toolchain exists.

Design requirements:
- Benedix navy/blue, white, and red identity.
- System light/dark mode; no manual theme toggle unless explicitly re-decided.
- Responsive mobile, tablet, desktop layouts.
- Consistent typography, spacing, controls, focus, loading, and error states.
- Fiori-inspired interaction clarity without copying SAP branding.
- English-only product UI for now; localization is deferred.

Do not create empty packages. Extract components from the current UI when the first additional app is implemented.

## 8. Target repository layout

Preserve the current root-level public `index.html`, `apps/`, `assets/`, and `platform/auth-worker/` while migrating incrementally.

```text
benedix.co/
├── index.html                    # current public entry; preserve until migration
├── assets/brand/                 # approved brand assets
├── apps/
│   ├── platform/                 # authenticated platform shell
│   ├── files/                    # future independent app
│   └── projects/                 # future independent app
├── packages/
│   ├── ui/                       # shared design system, when extracted
│   ├── auth-client/              # shared auth integration, when needed
│   └── contracts/                # shared API contracts, when needed
├── platform/
│   └── auth-worker/              # current central identity/API Worker
├── docs/architecture/
│   └── PLATFORM_ARCHITECTURE.md
├── PROJECT_CONTEXT.md
└── README.md
```

The current admin interface remains in the platform shell unless a concrete requirement justifies a separate app. The Worker-served home page can be migrated into `apps/platform` later; do not break production merely to match the target tree.

## 9. Hosting and deployment

- Keep Pages project `benedix-co` on repository root and `main` until a preview-tested migration is ready.
- Keep the current auth Worker and D1 database operational.
- For new independent apps, prefer a separately deployable Cloudflare Worker with Static Assets when server-side logic is needed; use static hosting for genuinely static apps.
- Each app gets a distinct deployment configuration and only the environment bindings it needs.
- Shared source does not require a shared runtime.
- Do not provision DNS, Access apps, production hostnames, databases, buckets, or paid resources without a concrete app requirement and deployment plan.

Release flow: focused branch → app checks/tests/build → preview deployment → verify access/auth/responsive UI/data isolation → promote to production. Keep code rollback separate from data migration rollback.

## 10. Data and storage

Choose the smallest service that meets the real feature requirements:
- D1 for relational records and metadata where SQLite-compatible SQL is sufficient. The current identity database remains owned by the identity service.
- R2 for file objects and large uploads when Files is implemented; store searchable metadata and ownership separately.
- KV only for suitable read-heavy, eventually consistent configuration/cache.
- Durable Objects only for coordinated state or real-time collaboration.
- Queues/Workflows only for background or durable multi-step processing.

Avoid one unrestricted database shared by all apps. Prefer app-owned tables/databases and narrow Worker bindings.

## 11. Implementation sequence

1. **Stabilize and document:** keep the public site, auth Worker, D1, and home dashboard running; define API, session, role, and navigation contracts.
2. **Extract platform shell:** move the current dashboard into a maintainable source directory while preserving URLs and behavior; keep admin tools integrated.
3. **Extract shared UI/contracts:** create reusable tokens/components and auth/API contracts only where real reuse exists.
4. **Build the first independent app:** choose one concrete app, decide whether it needs a subdomain, implement its UI/API/authorization/data ownership, integrate central identity, and test in preview.
5. **Add apps incrementally:** reuse the proven integration pattern; list an app in the launcher only when ready and protected.
6. **Harden operations:** CI, session rotation/revocation, CSRF, CORS, rate limits, audit events, backups, monitoring, and later localization.

## 12. Constraints

- No microservices for their own sake.
- No separate login/password database per app.
- No mandatory subdomain for every small feature.
- No premature database/storage provisioning.
- No public access to private app data.
- No frontend-only authorization.
- Do not change email infrastructure, MX/SPF/DKIM, EmailWorker, or inbox routing as part of platform work.
- Preserve current brand assets and system theme behavior.

## 13. Decision log

| Date | Decision | Consequence |
|---|---|---|
| 2026-12-02 | Adopt hybrid application architecture | Shared identity and platform shell; apps may be integrated or independently deployed |
| 2026-12-02 | Keep central identity and one Benedix account per person | Apps integrate with existing auth service |
| 2026-12-02 | Keep admin tools integrated by default | No separate admin subdomain unless later justified |
| 2026-12-02 | Preserve production infrastructure during architecture work | No DNS, Access, database, or hosting migration in this documentation step |
