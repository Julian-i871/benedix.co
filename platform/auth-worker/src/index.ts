import { page } from "../../../apps/platform/src/ui/page";
import { renderHomePage, renderUserCreationPage, renderUserOverviewPage, renderPreviewLoginPage } from "../../../apps/platform/src/ui/views";
interface Env {
  DB: D1Database;
  ADMIN_BOOTSTRAP_TOKEN: string;
  PREVIEW_MODE?: string;
  COOKIE_DOMAIN?: string;
  ALLOWED_ORIGINS?: string;
  PUBLIC_HOME_URL?: string;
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
function cookie(token: string, maxAge: number, domain?: string) {
  return `${COOKIE}=${token};${domain ? ` Domain=${domain};` : ""} Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
function getCookie(request: Request, name: string) {
  return request.headers.get("Cookie")?.split(";").map((v) => v.trim()).find((v) => v.startsWith(name + "="))?.slice(name.length + 1);
}
function allowedOrigins(env: Env) { return new Set((env.ALLOWED_ORIGINS || "https://benedix.co,https://home.benedix.co,https://auth.benedix.co").split(",").map((v) => v.trim()).filter(Boolean)); }
function validOrigin(request: Request, env: Env) { const origin = request.headers.get("Origin"); return !origin || allowedOrigins(env).has(origin); }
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
async function handleApi(request: Request, env: Env) {
  const url = new URL(request.url);
  const origin = request.headers.get("Origin");
  if (!validOrigin(request, env)) return json({ error: "Origin not allowed" }, 403);
  if (request.method === "OPTIONS") {
    if (!origin || !allowedOrigins(env).has(origin)) return new Response(null, { status: 403 });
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
  const cors = { "access-control-allow-origin": origin || env.PUBLIC_HOME_URL || "https://benedix.co", "access-control-allow-credentials": "true", "vary": "Origin" };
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
    return json({ ok: true, user: { email: user.email, role: user.role } }, 200, { ...cors, "set-cookie": cookie(token, SESSION_DAYS * 86400, env.COOKIE_DOMAIN) });
  }
  if (url.pathname === "/api/logout" && request.method === "POST") {
    const token = getCookie(request, COOKIE);
    if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await digest(token)).run();
    return json({ ok: true }, 200, { ...cors, "set-cookie": cookie("", 0, env.COOKIE_DOMAIN) });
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
    if ((url.hostname === "auth.benedix.co" || env.PREVIEW_MODE === "true") && url.pathname === "/setup" && request.method === "GET") {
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
    if (url.hostname === "home.benedix.co" || env.PREVIEW_MODE === "true") {
      const user = await currentUser(request, env);
      if (!user) return env.PREVIEW_MODE === "true" ? renderPreviewLoginPage({ apiBase: "", logoutRedirect: "/" }) : Response.redirect("https://benedix.co/?login=required", 302);
      const path = url.pathname.replace(/\/$/, "") || "/";
      if (path === "/admin-user-creation" || path === "/admin-user-overview") {
        if (user.role !== "admin") return Response.redirect("https://home.benedix.co/", 302);
        if (path === "/admin-user-creation") return renderUserCreationPage({ apiBase: "", logoutRedirect: "/" });
        return renderUserOverviewPage({ apiBase: "", logoutRedirect: "/" });
      }
      return renderHomePage(user, { apiBase: "", logoutRedirect: "/" });
    }
    return json({ service: "Benedix authentication service", status: "ok" });
  },
};
