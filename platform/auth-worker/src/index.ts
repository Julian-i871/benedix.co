interface Env {
  DB: D1Database;
  ADMIN_BOOTSTRAP_TOKEN: string;
  MCP_ACCESS_CLIENT_ID: string;
  MCP_ACCESS_CLIENT_SECRET: string;
}

const COOKIE = "benedix_session";
const SESSION_DAYS = 14;
const encoder = new TextEncoder();

function json(data: unknown, status = 200, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
}
function randomToken(bytes = 32) {
  const data = new Uint8Array(bytes);
  crypto.getRandomValues(data);
  return btoa(String.fromCharCode(...data)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function digest(value: string) {
  const hash = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function hashPassword(password: string, salt = randomToken(16)) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: encoder.encode(salt), iterations: 100000, hash: "SHA-256" }, key, 256);
  const value = btoa(String.fromCharCode(...new Uint8Array(bits)));
  return `pbkdf2-sha256$${salt}$${value}`;
}
async function verifyPassword(password: string, stored: string) {
  const [scheme, salt, expected] = stored.split("$");
  if (scheme !== "pbkdf2-sha256" || !salt || !expected) return false;
  return (await hashPassword(password, salt)).split("$")[2] === expected;
}
function cookie(token: string, maxAge: number) {
  return `${COOKIE}=${token}; Domain=.benedix.co; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
function getCookie(request: Request, name: string) {
  return request.headers.get("Cookie")?.split(";").map((v) => v.trim()).find((v) => v.startsWith(name + "="))?.slice(name.length + 1);
}
const ALLOWED_ORIGINS = new Set([
  "https://benedix.co",
  "https://home.benedix.co",
  "https://auth.benedix.co",
]);
function validOrigin(request: Request) {
  const origin = request.headers.get("Origin");
  return !origin || ALLOWED_ORIGINS.has(origin);
}
async function currentUser(request: Request, env: Env) {
  const token = getCookie(request, COOKIE);
  if (!token) return null;
  const tokenHash = await digest(token);
  const row = await env.DB.prepare(`
    SELECT users.id, users.email, users.role, users.status, sessions.id AS session_id
    FROM sessions JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ? AND sessions.expires_at > ? AND users.status = 'active'
  `).bind(tokenHash, Math.floor(Date.now() / 1000)).first<any>();
  if (!row) return null;
  await env.DB.prepare("UPDATE sessions SET last_seen_at = ? WHERE id = ?").bind(Math.floor(Date.now() / 1000), row.session_id).run();
  return row as { id: string; email: string; role: "admin" | "user"; status: string; session_id: string };
}
function page(title: string, body: string, sectionLabel = "Home") {
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#040b16"><title>${title} · Benedix</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet"><style>
  :root{color-scheme:dark;--bg:#040b16;--surface:#081426;--surface2:#0b1b31;--text:#f8f8f8;--muted:#9ba9bb;--subtle:#8293a8;--line:rgba(222,232,245,.14);--red:#e00213;--blue:#00438f;--input:#040b16;--shadow:rgba(0,0,0,.22)}
  @media(prefers-color-scheme:light){:root{color-scheme:light;--bg:#f4f6f9;--surface:#fff;--surface2:#e9eef5;--text:#101a29;--muted:#596779;--subtle:#718096;--line:rgba(18,36,59,.15);--red:#d40012;--blue:#00438f;--input:#fff;--shadow:rgba(18,36,59,.08)}}
  *{box-sizing:border-box}body{margin:0;min-height:100vh;background:var(--bg);color:var(--text);font:14px Manrope,system-ui,sans-serif;-webkit-font-smoothing:antialiased;transition:background .2s,color .2s}
  header{height:82px;padding:0 clamp(22px,5vw,76px);display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line)}.brand-wrap{display:flex;align-items:center;gap:13px;min-width:0}.brand{display:flex;align-items:center;gap:10px;font-size:15px;font-weight:800;letter-spacing:.2em;color:var(--text);text-decoration:none}.brand-logo{width:34px;height:34px;object-fit:contain}.brand-word span{color:var(--red)}.page-context{padding-left:14px;border-left:1px solid var(--line);color:var(--muted);font:10px "DM Mono",monospace;letter-spacing:.12em;text-transform:uppercase;white-space:nowrap}.header-actions{display:flex;align-items:center;gap:12px}.meta,.eyebrow,.section-kicker,.tool-label{font:10px "DM Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--subtle)}.signout{display:inline-flex;align-items:center;justify-content:center;gap:9px;padding:10px 13px;border:1px solid var(--line);background:transparent;color:var(--text);font:10px "DM Mono",monospace;letter-spacing:.1em;text-transform:uppercase;cursor:pointer}.signout:hover{border-color:var(--red)}
  main{width:100%;padding:clamp(42px,6vw,82px) clamp(22px,5vw,76px) 72px}.welcome{margin-bottom:clamp(42px,6vw,72px)}.eyebrow{display:flex;align-items:center;gap:10px}.eyebrow:before{content:"";width:22px;height:2px;background:var(--red)}h1{font-size:clamp(42px,6vw,68px);line-height:1.02;letter-spacing:-.07em;font-weight:600;margin:18px 0 12px}.welcome-name{color:var(--red)}.welcome-sub{color:var(--muted);font-size:14px;line-height:1.7;margin:0}.section{margin-top:54px}.section-head{display:flex;align-items:baseline;justify-content:space-between;gap:20px;margin-bottom:20px;padding-bottom:14px;border-bottom:1px solid var(--line)}.section-title{font-size:clamp(21px,3vw,27px);letter-spacing:-.045em;font-weight:600;margin:0}.section-kicker{white-space:nowrap}
  .app-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.app-card{min-height:150px;padding:21px 22px;display:flex;flex-direction:column;align-items:flex-start;text-align:left;background:var(--surface);border:1px solid var(--line);color:var(--text);text-decoration:none;position:relative;transition:transform .18s,border-color .18s,background .2s;box-shadow:0 8px 26px var(--shadow)}.app-card:hover{transform:translateY(-2px);border-color:rgba(224,2,19,.6)}.app-icon{width:34px;height:34px;display:grid;place-items:center;background:var(--surface2);color:var(--red);font-size:17px;margin-bottom:18px}.app-name{font-size:15px;font-weight:700;letter-spacing:-.02em}.app-description{margin-top:6px;color:var(--muted);font-size:12px;line-height:1.65}.app-status{margin-top:auto;padding-top:18px;color:var(--subtle);font:9px "DM Mono",monospace;letter-spacing:.1em;text-transform:uppercase}
  .admin-tools{display:grid;grid-template-columns:minmax(280px,1.1fr) minmax(280px,.9fr);gap:14px}.admin-panel{padding:24px;background:var(--surface);border:1px solid var(--line);box-shadow:0 8px 26px var(--shadow)}.admin-panel h3{margin:0;font-size:17px;letter-spacing:-.03em}.admin-panel>p{margin:8px 0 0;color:var(--muted);font-size:12px;line-height:1.7}.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:20px}.field label{display:block;margin:0 0 7px;color:var(--subtle);font:10px "DM Mono",monospace;letter-spacing:.1em;text-transform:uppercase}.field input{width:100%;padding:12px 13px;border:1px solid var(--line);background:var(--input);color:var(--text);font:13px Manrope,sans-serif;outline:none}.field input:focus{border-color:var(--blue)}button.primary{grid-column:1/-1;justify-self:start;padding:12px 17px;background:var(--red);color:white;border:0;font:10px "DM Mono",monospace;letter-spacing:.1em;text-transform:uppercase;cursor:pointer}button.primary:hover{filter:brightness(.9)}button:disabled{opacity:.55;cursor:wait}.message{min-height:18px;margin:12px 0 0!important;color:var(--red)!important;font-size:12px!important}.user-list{margin:17px 0 0;padding:0;list-style:none;border-top:1px solid var(--line)}.user-list li{display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-bottom:1px solid var(--line);font-size:12px}.user-role{color:var(--subtle);font:9px "DM Mono",monospace;letter-spacing:.1em;text-transform:uppercase}.footer{margin:0 clamp(22px,5vw,76px);padding:22px 0;border-top:1px solid var(--line);display:flex;justify-content:space-between;color:var(--subtle);font:9px "DM Mono",monospace;letter-spacing:.1em}
  @media(max-width:760px){.app-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.admin-tools{grid-template-columns:1fr}.section{margin-top:44px}}@media(max-width:520px){header{height:70px}.meta{display:none}.theme-toggle,.signout{padding:9px 10px}.app-grid{grid-template-columns:1fr}.app-card{min-height:130px}.form-grid{grid-template-columns:1fr}.footer{gap:12px;flex-wrap:wrap}}
  
  /* Benedix Fiori-inspired visual layer */
  body{font-family:"72","72full",Arial,Helvetica,sans-serif}
  header{height:76px}
  .brand{font-family:"72","72full",Arial,Helvetica,sans-serif;letter-spacing:.12em}
  .page-context{font:12px "72","72full",Arial,Helvetica,sans-serif;letter-spacing:.04em;text-transform:none}
  .meta,.eyebrow,.section-kicker,.tool-label,.app-status,.field label,.user-role,.footer{font-family:"72","72full",Arial,Helvetica,sans-serif;letter-spacing:.04em;text-transform:none}
  main{padding-top:clamp(34px,5vw,64px)}
  h1{font-size:clamp(32px,4vw,44px);line-height:1.15;letter-spacing:-.025em;font-weight:600;margin:14px 0 10px}
  .eyebrow:before{width:18px;height:3px;border-radius:3px}
  .section{margin-top:46px}
  .section-head{padding-bottom:12px;margin-bottom:18px}
  .section-title{font-size:22px;letter-spacing:-.015em;font-weight:600}
  .section-kicker{font-size:12px}
  .app-grid{gap:16px}
  .app-card{min-height:164px;padding:20px;border-radius:12px;border:2px solid transparent;background:linear-gradient(var(--surface),var(--surface)) padding-box,linear-gradient(135deg,var(--red),var(--blue)) border-box;box-shadow:0 2px 8px var(--shadow);transition:transform .16s ease,box-shadow .16s ease,filter .16s ease}
  .app-card:hover{transform:translateY(-2px);box-shadow:0 6px 18px var(--shadow);filter:saturate(1.18) brightness(1.04)}
  .app-icon{width:40px;height:40px;border-radius:10px;margin-bottom:16px;font-size:19px}
  .app-name{font-size:16px;font-weight:600;letter-spacing:0}
  .app-description{font-size:13px;line-height:1.5}
  .app-status{font-size:11px;padding-top:14px}
  .admin-panel{border-radius:12px;padding:24px;box-shadow:0 2px 8px var(--shadow)}
  .admin-panel h3{font-size:18px;letter-spacing:0}
  .field label{font-size:12px}
  .field input{border-radius:8px;padding:12px 14px;font:14px "72","72full",Arial,Helvetica,sans-serif}
  .field input:focus{outline:2px solid color-mix(in srgb,var(--blue) 30%,transparent);outline-offset:0}
  button.primary{border-radius:8px;padding:12px 18px;font:14px "72","72full",Arial,Helvetica,sans-serif;letter-spacing:0;text-transform:none}
  .signout{border-radius:8px;padding:9px 15px;font:14px "72","72full",Arial,Helvetica,sans-serif;letter-spacing:0;text-transform:none}
  .home-button{text-decoration:none}
  .user-list li{font-size:14px}
  .user-role{font-size:12px}
  .footer{font-size:11px}
  @media(max-width:520px){header{height:70px}.app-card{min-height:145px}.section{margin-top:38px}}

  @media(prefers-reduced-motion:reduce){*{transition:none!important}}
  </style></head><body><header><div class="brand-wrap"><a class="brand" href="https://benedix.co" aria-label="Benedix start page"><picture><source srcset="https://benedix.co/assets/brand/logo-light-600px.svg" media="(prefers-color-scheme: light)"><img class="brand-logo" src="https://benedix.co/assets/brand/logo-dark-600px.svg" alt=""></picture><span class="brand-word">BENE<span>D</span>IX</span></a><span class="page-context">${sectionLabel}</span></div><div class="header-actions"><a class="signout home-button" href="/" aria-label="Home on this domain">Home</a><button class="signout" id="logout" type="button">Sign out</button></div></header><main>${body}</main><footer class="footer"><span>© ${new Date().getFullYear()} BENEDIX</span><span>INDEPENDENT BY DESIGN.</span></footer><script>document.getElementById("logout")?.addEventListener("click",async()=>{try{await fetch("https://auth.benedix.co/api/logout",{method:"POST",credentials:"include"})}finally{location.href="https://benedix.co"}})</script></body></html>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
async function handleApi(request: Request, env: Env) {
  const url = new URL(request.url);
  const origin = request.headers.get("Origin");
  if (!validOrigin(request)) return json({ error: "Origin not allowed" }, 403);
  if (request.method === "OPTIONS") {
    if (!origin || !ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403 });
    return new Response(null, { headers: {
      "access-control-allow-origin": origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-methods": "GET,POST,OPTIONS",
      "access-control-allow-headers": "content-type,x-bootstrap-token",
      "access-control-max-age": "600",
      "vary": "Origin",
    } });
  }
  if (request.method === "POST" && url.pathname !== "/api/bootstrap" && !origin) {
    return json({ error: "Origin required" }, 403);
  }
  const cors = { "access-control-allow-origin": origin || "https://benedix.co", "access-control-allow-credentials": "true", "vary": "Origin" };
  if (url.pathname === "/api/bootstrap" && request.method === "POST") {
    if (!env.ADMIN_BOOTSTRAP_TOKEN || request.headers.get("X-Bootstrap-Token") !== env.ADMIN_BOOTSTRAP_TOKEN) return json({ error: "Forbidden" }, 403, cors);
    const existing = await env.DB.prepare("SELECT id, password_hash FROM users WHERE role = 'admin' LIMIT 1").first<any>();
    if (existing?.password_hash) return json({ error: "Admin already initialized" }, 409, cors);
    const body = await request.json() as { password?: string };
    if (!body.password || body.password.length < 14) return json({ error: "Password must contain at least 14 characters" }, 400, cors);
    const now = Math.floor(Date.now() / 1000);
    const id = crypto.randomUUID();
    const passwordHash = await hashPassword(body.password);
    if (existing) {
      await env.DB.prepare("UPDATE users SET password_hash = ?, status = 'active', updated_at = ? WHERE id = ?")
        .bind(passwordHash, now, existing.id).run();
    } else {
      await env.DB.prepare("INSERT INTO users (id,email,password_hash,role,status,created_at,updated_at) VALUES (?, ?, ?, 'admin', 'active', ?, ?)")
        .bind(id, "admin@benedix.co", passwordHash, now, now).run();
    }
    return json({ ok: true, email: "admin@benedix.co" }, 201, cors);
  }
  if (url.pathname === "/api/login" && request.method === "POST") {
    const body = await request.json() as { email?: string; password?: string };
    const email = body.email?.trim().toLowerCase();
    if (!email || !body.password) return json({ error: "Email and password required" }, 400, cors);
    const user = await env.DB.prepare("SELECT id,email,password_hash,role,status FROM users WHERE email = ?").bind(email).first<any>();
    if (!user || user.status !== "active" || !user.password_hash || !(await verifyPassword(body.password, user.password_hash))) return json({ error: "Invalid email or password" }, 401, cors);
    const token = randomToken();
    const now = Math.floor(Date.now() / 1000);
    const expires = now + SESSION_DAYS * 86400;
    await env.DB.prepare("INSERT INTO sessions (id,user_id,token_hash,expires_at,created_at,last_seen_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), user.id, await digest(token), expires, now, now).run();
    return json({ ok: true, user: { email: user.email, role: user.role } }, 200, { ...cors, "set-cookie": cookie(token, SESSION_DAYS * 86400) });
  }
  if (url.pathname === "/api/logout" && request.method === "POST") {
    const token = getCookie(request, COOKIE);
    if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await digest(token)).run();
    return json({ ok: true }, 200, { ...cors, "set-cookie": cookie("", 0) });
  }
  if (url.pathname === "/api/mcp-health" && request.method === "GET") {
    const user = await currentUser(request, env);
    if (!user || user.role !== "admin") return json({ error: "Forbidden" }, 403, cors);

    try {
      if (!env.MCP_ACCESS_CLIENT_ID || !env.MCP_ACCESS_CLIENT_SECRET) {
        return json({ error: "MCP health-check credentials are not configured" }, 503, cors);
      }
      const response = await fetch("https://mcp-shared-intelligence.benedix.co/health", {
        headers: {
          "accept": "application/json",
          "CF-Access-Client-Id": env.MCP_ACCESS_CLIENT_ID,
          "CF-Access-Client-Secret": env.MCP_ACCESS_CLIENT_SECRET,
        },
        signal: AbortSignal.timeout(8000),
      });
      const data = await response.json() as { service?: string; status?: string; checks?: { database?: string }; timestamp?: string };
      return json({
        reachable: response.ok,
        http_status: response.status,
        service: data.service ?? "Benedix Shared Intelligence",
        status: data.status ?? "unknown",
        checks: data.checks ?? {},
        checked_at: new Date().toISOString(),
        server_timestamp: data.timestamp ?? null,
      }, 200, cors);
    } catch {
      return json({
        reachable: false,
        http_status: null,
        service: "Benedix Shared Intelligence",
        status: "offline",
        checks: {},
        checked_at: new Date().toISOString(),
      }, 200, cors);
    }
  }
  if (url.pathname === "/api/me" && request.method === "GET") {
    const user = await currentUser(request, env);
    return user ? json({ authenticated: true, user: { email: user.email, role: user.role } }, 200, cors) : json({ authenticated: false }, 401, cors);
  }
  if (url.pathname === "/api/users" && request.method === "GET") {
    const user = await currentUser(request, env);
    if (!user || user.role !== "admin") return json({ error: "Forbidden" }, 403, cors);
    const rows = await env.DB.prepare("SELECT id,email,role,status,created_at FROM users ORDER BY created_at").all();
    return json({ users: rows.results }, 200, cors);
  }
  if (url.pathname === "/api/users" && request.method === "POST") {
    const admin = await currentUser(request, env);
    if (!admin || admin.role !== "admin") return json({ error: "Forbidden" }, 403, cors);
    const body = await request.json() as { email?: string; password?: string };
    const email = body.email?.trim().toLowerCase();
    if (!email || !/^[^\s@]+@benedix\.co$/.test(email) || !body.password || body.password.length < 14) return json({ error: "Use a valid @benedix.co address and a password of at least 14 characters" }, 400, cors);
    const now = Math.floor(Date.now() / 1000);
    try {
      await env.DB.prepare("INSERT INTO users (id,email,password_hash,role,status,created_at,updated_at) VALUES (?, ?, ?, 'user', 'active', ?, ?)")
        .bind(crypto.randomUUID(), email, await hashPassword(body.password), now, now).run();
    } catch { return json({ error: "User already exists or could not be created" }, 409, cors); }
    return json({ ok: true, email }, 201, cors);
  }
  return json({ error: "Not found" }, 404, cors);
}
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.hostname === "auth.benedix.co" && url.pathname === "/setup" && request.method === "GET") {
      return page("Administrator setup", `<div class="muted">BENEDIX · INITIAL SETUP</div>
        <h1>Activate administrator</h1>
        <p>This one-time setup activates <strong>admin@benedix.co</strong>. Choose a unique password of at least 14 characters. Do not reuse a password from another service.</p>
        <form id="setup">
          <label>Bootstrap token</label><input name="token" type="password" autocomplete="off" required>
          <label>Administrator password</label><input name="password" type="password" minlength="14" autocomplete="new-password" required>
          <label>Confirm password</label><input name="confirm" type="password" minlength="14" autocomplete="new-password" required>
          <button type="submit">Activate administrator</button>
          <p id="result" class="muted" role="status" aria-live="polite"></p>
        </form>
        <script>
          document.getElementById("setup").onsubmit = async event => {
            event.preventDefault();
            const form = event.currentTarget;
            const data = Object.fromEntries(new FormData(form));
            const result = document.getElementById("result");
            if (data.password !== data.confirm) { result.textContent = "The passwords do not match."; return; }
            const button = form.querySelector("button");
            button.disabled = true; result.textContent = "Activating…";
            try {
              const response = await fetch("/api/bootstrap", {method:"POST",headers:{"content-type":"application/json","X-Bootstrap-Token":data.token},body:JSON.stringify({password:data.password})});
              const payload = await response.json();
              if (!response.ok) throw new Error(payload.error || "Setup failed.");
              form.reset(); result.textContent = "Administrator activated. You can now sign in at benedix.co.";
            } catch (error) { result.textContent = error.message || "Setup failed."; }
            finally { button.disabled = false; }
          };
        </script>`);
    }
    if (url.pathname.startsWith("/api/")) return handleApi(request, env);
    if (url.hostname === "home.benedix.co") {
      const user = await currentUser(request, env);
      if (!user) return Response.redirect("https://benedix.co/?login=required", 302);
      const displayName = user.role === "admin" ? "Admin" : user.email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
      const safeName = displayName.replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "\"":"&quot;", "'":"&#39;" }[char] || char));
      const safeEmail = user.email.replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "\"":"&quot;", "'":"&#39;" }[char] || char));
      const path = url.pathname.replace(/\/$/, "") || "/";
      if (path === "/admin-user-creation" || path === "/admin-user-overview" || path === "/admin-system-status") {
        if (user.role !== "admin") return Response.redirect("https://home.benedix.co/", 302);
        if (path === "/admin-system-status") {
          return page("System Status", `<section class="welcome"><div class="eyebrow">Administrator access</div><h1>System <span class="welcome-name">Status.</span></h1><p class="welcome-sub">Live health monitoring for Benedix Shared Intelligence and its database.</p></section><section class="admin-panel"><div style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap"><div><h3 id="mcp-status-title">Benedix MCP Server</h3><p id="mcp-status-description">Checking service availability…</p></div><span id="mcp-status-badge" class="user-role">Checking</span></div><ul class="user-list"><li><span>Worker endpoint</span><span id="mcp-worker-status" class="user-role">Checking</span></li><li><span>D1 database</span><span id="mcp-db-status" class="user-role">Checking</span></li><li><span>Last checked</span><span id="mcp-checked-at" class="user-role">—</span></li></ul><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-top:18px"><button class="primary" id="mcp-refresh" type="button">Refresh status</button><a class="signout" href="https://mcp-shared-intelligence.benedix.co/health" target="_blank" rel="noopener noreferrer">Open health endpoint</a></div><p id="mcp-status-error" class="message" role="status" aria-live="polite"></p></section><script>
          const badge=document.getElementById("mcp-status-badge"),description=document.getElementById("mcp-status-description"),worker=document.getElementById("mcp-worker-status"),database=document.getElementById("mcp-db-status"),checked=document.getElementById("mcp-checked-at"),error=document.getElementById("mcp-status-error"),refresh=document.getElementById("mcp-refresh");
          const label=value=>value==="ok"?"Operational":value==="error"?"Error":value==="offline"?"Offline":"Unknown";
          async function checkStatus(){refresh.disabled=true;description.textContent="Checking service availability…";error.textContent="";try{const response=await fetch("https://auth.benedix.co/api/mcp-health",{credentials:"include",cache:"no-store"});const data=await response.json();if(!response.ok)throw new Error(data.error||"Status check failed");badge.textContent=data.status==="ok"?"Operational":data.status==="degraded"?"Degraded":"Offline";worker.textContent=data.reachable?"Reachable":"Unreachable";database.textContent=label(data.checks?.database);checked.textContent=new Date(data.checked_at).toLocaleString();description.textContent=data.status==="ok"?"All monitored components are operational.":data.status==="degraded"?"The service is reachable, but a component needs attention.":"The MCP service could not be reached.";badge.style.color=data.status==="ok"?"#8fcf62":"#e66b72";}catch(e){badge.textContent="Error";badge.style.color="#e66b72";worker.textContent="Unknown";database.textContent="Unknown";description.textContent="Unable to retrieve service status.";error.textContent=e.message||"Status check failed."}finally{refresh.disabled=false}}
          refresh.addEventListener("click",checkStatus);checkStatus();setInterval(checkStatus,30000);
        </script>`, "System Status");
        }
        if (path === "/admin-user-creation") {
          return page("User Creation", `<section class="welcome"><div class="eyebrow">Administrator access</div><h1>Create <span class="welcome-name">User.</span></h1><p class="welcome-sub">Create a new Benedix account. Only @benedix.co email addresses are accepted.</p></section><section class="admin-panel"><form id="create"><div class="form-grid"><div class="field"><label for="new-email">Email address</label><input id="new-email" name="email" type="email" placeholder="name@benedix.co" required></div><div class="field"><label for="new-password">Temporary password</label><input id="new-password" name="password" type="password" minlength="14" autocomplete="new-password" placeholder="At least 14 characters" required></div><button class="primary" id="create-button" type="submit">Create account</button></div></form><p id="result" class="message" role="status" aria-live="polite"></p></section><script>
          async function createUser(body){const r=await fetch("https://auth.benedix.co/api/users",{method:"POST",credentials:"include",headers:{"content-type":"application/json"},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw new Error(d.error||"Request failed");return d}
          const form=document.getElementById("create"),result=document.getElementById("result"),button=document.getElementById("create-button");
          form.onsubmit=async e=>{e.preventDefault();button.disabled=true;result.textContent="Creating account…";try{const d=await createUser(Object.fromEntries(new FormData(form)));result.textContent="Account created: "+d.email;form.reset()}catch(error){result.textContent=error.message}finally{button.disabled=false}};
        </script>`, "User Creation");
        }
        return page("User Overview", `<section class="welcome"><div class="eyebrow">Administrator access</div><h1>User <span class="welcome-name">Overview.</span></h1><p class="welcome-sub">Accounts currently registered on the Benedix platform.</p></section><section class="admin-panel"><ul id="users" class="user-list" aria-live="polite"></ul><p id="user-error" class="message" role="status" aria-live="polite"></p></section><script>
          async function loadUsers(){const list=document.getElementById("users"),error=document.getElementById("user-error");try{const r=await fetch("https://auth.benedix.co/api/users",{credentials:"include"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Request failed");list.replaceChildren();for(const u of d.users||[]){const li=document.createElement("li"),email=document.createElement("span"),role=document.createElement("span");email.textContent=u.email;role.className="user-role";role.textContent=u.role+" · "+u.status;li.append(email,role);list.append(li)}}catch(e){error.textContent=e.message}}
          loadUsers();
        </script>`, "User Overview");
      }
      const adminPanel = user.role === "admin" ? `<section class="section" aria-labelledby="admin-title"><div class="section-head"><h2 class="section-title" id="admin-title">Admin Tools</h2><span class="section-kicker">ADMINISTRATOR ACCESS</span></div><div class="app-grid"><a class="app-card" href="/admin-user-creation"><span class="app-icon">＋</span><span class="app-name">Create User</span><span class="app-description">Create a new Benedix account.</span></a><a class="app-card" href="/admin-user-overview"><span class="app-icon">▤</span><span class="app-name">User Overview</span><span class="app-description">View all registered platform accounts.</span></a><a class="app-card" href="/admin-system-status"><span class="app-icon">◉</span><span class="app-name">System Status</span><span class="app-description">Monitor MCP server and database availability.</span></a></div></section>` : "";
      return page("Home", `<section class="welcome"><div class="eyebrow">Your digital home</div><h1>Welcome, <span class="welcome-name">${safeName}.</span></h1><p class="welcome-sub">${safeEmail}</p></section>${adminPanel}<section class="section" aria-labelledby="personal-title"><div class="section-head"><h2 class="section-title" id="personal-title">Personal Apps</h2><span class="section-kicker">YOUR PRIVATE SPACE</span></div><div class="app-grid"><a class="app-card" href="#" aria-disabled="true"><span class="app-icon">◈</span><span class="app-name">Personal Dashboard</span><span class="app-description">Your personal overview and everyday workspace.</span><span class="app-status">Coming soon</span></a><a class="app-card" href="#" aria-disabled="true"><span class="app-icon">▤</span><span class="app-name">Files</span><span class="app-description">Your documents and personal file library.</span><span class="app-status">Coming soon</span></a><a class="app-card" href="#" aria-disabled="true"><span class="app-icon">✧</span><span class="app-name">Projects</span><span class="app-description">A central place for your ideas and ongoing work.</span><span class="app-status">Coming soon</span></a></div></section><section class="section" aria-labelledby="family-title"><div class="section-head"><h2 class="section-title" id="family-title">Family Apps</h2><span class="section-kicker">SHARED SPACE</span></div><div class="app-grid"><a class="app-card" href="#" aria-disabled="true"><span class="app-icon">⌂</span><span class="app-name">Family Dashboard</span><span class="app-description">Shared family information and useful shortcuts.</span><span class="app-status">Coming soon</span></a><a class="app-card" href="#" aria-disabled="true"><span class="app-icon">▧</span><span class="app-name">Family Files</span><span class="app-description">Shared documents and resources.</span><span class="app-status">Coming soon</span></a></div></section><script>
      async function api(path,body){const r=await fetch("https://auth.benedix.co"+path,{method:body?"POST":"GET",credentials:"include",headers:body?{"content-type":"application/json"}:{},body:body?JSON.stringify(body):undefined});const d=await r.json();if(!r.ok)throw new Error(d.error||"Request failed");return d}
      const form=document.getElementById("create");if(form){const list=document.getElementById("users"),result=document.getElementById("result"),userError=document.getElementById("user-error"),button=document.getElementById("create-button");const load=async()=>{try{const d=await api("/api/users");list.replaceChildren();for(const u of d.users||[]){const li=document.createElement("li"),email=document.createElement("span"),role=document.createElement("span");email.textContent=u.email;role.className="user-role";role.textContent=u.role+" · "+u.status;li.append(email,role);list.append(li)}}catch(e){userError.textContent=e.message}};load();form.onsubmit=async e=>{e.preventDefault();button.disabled=true;result.textContent="Creating account…";try{const d=await api("/api/users",Object.fromEntries(new FormData(form)));result.textContent="Account created: "+d.email;form.reset();await load()}catch(error){result.textContent=error.message}finally{button.disabled=false}}}
      </script>`);
    }
    return json({ service: "Benedix authentication service", status: "ok" });
  },
};
