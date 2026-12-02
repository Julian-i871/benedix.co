interface Env {
  DB: D1Database;
  ADMIN_BOOTSTRAP_TOKEN: string;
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
import { page } from "./ui/page";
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
      if (path === "/admin-user-creation" || path === "/admin-user-overview") {
        if (user.role !== "admin") return Response.redirect("https://home.benedix.co/", 302);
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
      const adminPanel = user.role === "admin" ? `<section class="section" aria-labelledby="admin-title"><div class="section-head"><h2 class="section-title" id="admin-title">Admin Tools</h2><span class="section-kicker">ADMINISTRATOR ACCESS</span></div><div class="app-grid"><a class="app-card" href="/admin-user-creation"><span class="app-icon">＋</span><span class="app-name">Create User</span><span class="app-description">Create a new Benedix account.</span></a><a class="app-card" href="/admin-user-overview"><span class="app-icon">▤</span><span class="app-name">User Overview</span><span class="app-description">View all registered platform accounts.</span></a></div></section>` : "";
      return page("Home", `<section class="welcome"><div class="eyebrow">Your digital home</div><h1>Welcome, <span class="welcome-name">${safeName}.</span></h1><p class="welcome-sub">${safeEmail}</p></section>${adminPanel}<section class="section" aria-labelledby="personal-title"><div class="section-head"><h2 class="section-title" id="personal-title">Personal Apps</h2><span class="section-kicker">YOUR PRIVATE SPACE</span></div><div class="app-grid"><a class="app-card" href="#" aria-disabled="true"><span class="app-icon">◈</span><span class="app-name">Personal Dashboard</span><span class="app-description">Your personal overview and everyday workspace.</span><span class="app-status">Coming soon</span></a><a class="app-card" href="#" aria-disabled="true"><span class="app-icon">▤</span><span class="app-name">Files</span><span class="app-description">Your documents and personal file library.</span><span class="app-status">Coming soon</span></a><a class="app-card" href="#" aria-disabled="true"><span class="app-icon">✧</span><span class="app-name">Projects</span><span class="app-description">A central place for your ideas and ongoing work.</span><span class="app-status">Coming soon</span></a></div></section><section class="section" aria-labelledby="family-title"><div class="section-head"><h2 class="section-title" id="family-title">Family Apps</h2><span class="section-kicker">SHARED SPACE</span></div><div class="app-grid"><a class="app-card" href="#" aria-disabled="true"><span class="app-icon">⌂</span><span class="app-name">Family Dashboard</span><span class="app-description">Shared family information and useful shortcuts.</span><span class="app-status">Coming soon</span></a><a class="app-card" href="#" aria-disabled="true"><span class="app-icon">▧</span><span class="app-name">Family Files</span><span class="app-description">Shared documents and resources.</span><span class="app-status">Coming soon</span></a></div></section><script>
      async function api(path,body){const r=await fetch("https://auth.benedix.co"+path,{method:body?"POST":"GET",credentials:"include",headers:body?{"content-type":"application/json"}:{},body:body?JSON.stringify(body):undefined});const d=await r.json();if(!r.ok)throw new Error(d.error||"Request failed");return d}
      const form=document.getElementById("create");if(form){const list=document.getElementById("users"),result=document.getElementById("result"),userError=document.getElementById("user-error"),button=document.getElementById("create-button");const load=async()=>{try{const d=await api("/api/users");list.replaceChildren();for(const u of d.users||[]){const li=document.createElement("li"),email=document.createElement("span"),role=document.createElement("span");email.textContent=u.email;role.className="user-role";role.textContent=u.role+" · "+u.status;li.append(email,role);list.append(li)}}catch(e){userError.textContent=e.message}};load();form.onsubmit=async e=>{e.preventDefault();button.disabled=true;result.textContent="Creating account…";try{const d=await api("/api/users",Object.fromEntries(new FormData(form)));result.textContent="Account created: "+d.email;form.reset();await load()}catch(error){result.textContent=error.message}finally{button.disabled=false}}}
      </script>`);
    }
    return json({ service: "Benedix authentication service", status: "ok" });
  },
};
