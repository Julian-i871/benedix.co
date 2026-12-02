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
function page(title: string, body: string) {
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#040b16"><title>${title} · Benedix</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet"><style>
  :root{color-scheme:dark;--bg:#040b16;--surface:#081426;--surface2:#0b1b31;--white:#f8f8f8;--muted:#9ba9bb;--line:rgba(222,232,245,.13);--red:#e00213;--blue:#00438f}
  *{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 80% 0%,rgba(0,67,143,.2),transparent 38rem),var(--bg);color:var(--white);font:14px Manrope,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
  .shell{width:min(1080px,calc(100% - 48px));margin:auto}header{height:88px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line)}.brand{font-size:15px;font-weight:800;letter-spacing:.22em}.brand span{color:var(--red)}.eyebrow,.meta,.nav-button{font:10px "DM Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:#91a2b7}.eyebrow{display:flex;align-items:center;gap:10px}.eyebrow:before{content:"";width:22px;height:2px;background:var(--red)}
  main{padding:62px 0 72px}.welcome{display:flex;justify-content:space-between;align-items:end;gap:24px;margin-bottom:38px}h1{font-size:clamp(38px,6vw,58px);line-height:1.04;letter-spacing:-.065em;font-weight:600;margin:15px 0 10px}.sub{color:var(--muted);line-height:1.7;margin:0}.account{color:#b7c4d4;font-size:12px;text-align:right}.account strong{display:block;color:white;font-weight:600;margin-top:5px}
  .spaces{display:grid;grid-template-columns:1fr 1fr;gap:16px}.space{min-height:270px;padding:28px;display:flex;flex-direction:column;background:linear-gradient(145deg,rgba(255,255,255,.035),transparent 70%),var(--surface);border:1px solid var(--line);position:relative;overflow:hidden}.space:before{content:"";position:absolute;left:0;top:0;width:100%;height:2px;background:linear-gradient(90deg,var(--red),var(--blue))}.space-number{font:10px "DM Mono",monospace;color:#8192a7;letter-spacing:.13em}.space-icon{font-size:22px;color:var(--red);margin-top:25px}.space h2{font-size:30px;letter-spacing:-.05em;font-weight:600;margin:10px 0}.space p{max-width:340px;color:var(--muted);line-height:1.8;font-size:13px;margin:0}.space-foot{margin-top:auto;padding-top:24px;display:flex;align-items:center;justify-content:space-between;color:#8394a8;font:9px "DM Mono",monospace;letter-spacing:.1em;text-transform:uppercase}.dot{width:6px;height:6px;background:var(--red);border-radius:50%;display:inline-block;margin-right:8px}
  .admin{margin-top:42px;padding:28px;background:var(--surface);border:1px solid var(--line)}.admin-head{display:flex;justify-content:space-between;gap:20px;align-items:start}h2{margin:0;font-size:22px;letter-spacing:-.04em}.admin p{color:var(--muted);line-height:1.7;font-size:12px}.form-grid{display:grid;grid-template-columns:1fr 1fr auto;gap:12px;align-items:end;margin-top:20px}label{display:block;margin:0 0 7px;color:#c8d3e0;font:10px "DM Mono",monospace;letter-spacing:.1em;text-transform:uppercase}input{width:100%;padding:12px 13px;border:1px solid #31435b;background:var(--bg);color:white;font:13px Manrope,sans-serif;outline:none}input:focus{border-color:var(--blue)}button{padding:12px 16px;background:var(--red);color:white;border:0;font:10px "DM Mono",monospace;letter-spacing:.1em;text-transform:uppercase;cursor:pointer}button:hover{background:#b90010}button:disabled{opacity:.55;cursor:wait}.user-list{margin:20px 0 0;padding:0;list-style:none;border-top:1px solid var(--line)}.user-list li{display:flex;justify-content:space-between;gap:16px;padding:13px 0;border-bottom:1px solid var(--line);font-size:12px}.user-role{color:#8192a7;font:9px "DM Mono",monospace;letter-spacing:.1em;text-transform:uppercase}.message{min-height:18px;margin:12px 0 0!important;color:#ff8790!important}.footer{display:flex;justify-content:space-between;align-items:center;padding:22px 0;border-top:1px solid var(--line);color:#71839a;font:9px "DM Mono",monospace;letter-spacing:.1em}.signout{background:transparent;border:1px solid var(--line);color:#d9e2ed}.signout:hover{border-color:var(--red);background:rgba(224,2,19,.08)}
  @media(max-width:680px){.shell{width:calc(100% - 36px)}main{padding:44px 0}.welcome{align-items:start;flex-direction:column}.account{text-align:left}.spaces{grid-template-columns:1fr}.space{min-height:235px}.form-grid{grid-template-columns:1fr}.admin{padding:22px}.footer{gap:15px;flex-wrap:wrap}}
  </style></head><body><div class="shell"><header><a class="brand" href="https://benedix.co">BENE<span>D</span>IX</a><span class="meta">PRIVATE PLATFORM</span></header><main>${body}</main><footer class="footer"><span>© ${new Date().getFullYear()} BENEDIX</span><span>INDEPENDENT BY DESIGN.</span></footer></div></body></html>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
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
      const adminPanel = user.role === "admin" ? `<section class="admin"><div class="admin-head"><div><div class="eyebrow">Account management</div><h2 style="margin-top:12px">Users</h2><p>Create and manage access to the Benedix platform. New accounts are restricted to @benedix.co addresses.</p></div><span class="meta">ADMIN</span></div><form id="create"><div class="form-grid"><div><label for="new-email">Email address</label><input id="new-email" name="email" type="email" placeholder="name@benedix.co" required></div><div><label for="new-password">Temporary password</label><input id="new-password" name="password" type="password" minlength="14" autocomplete="new-password" placeholder="At least 14 characters" required></div><button id="create-button" type="submit">Create user</button></div></form><p id="result" class="message" role="status" aria-live="polite"></p><ul id="users" class="user-list" aria-live="polite"></ul></section>` : "";
      const safeEmail = user.email.replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "\"":"&quot;", "'":"&#39;" }[char] || char));
      return page("Home", `<div class="welcome"><div><div class="eyebrow">Your digital home</div><h1>Welcome back.</h1><p class="sub">Choose where you want to go. Your spaces, connected.</p></div><div class="account">SIGNED IN AS<strong>${safeEmail}</strong></div></div><section class="spaces" aria-label="Your spaces"><article class="space"><span class="space-number">01 / PRIVATE SPACE</span><span class="space-icon">◈</span><h2>Personal</h2><p>Your personal environment for applications, projects, files and everyday workflows.</p><div class="space-foot"><span><i class="dot"></i>Workspace</span><span>Coming soon</span></div></article><article class="space"><span class="space-number">02 / SHARED SPACE</span><span class="space-icon">⌂</span><h2>Family</h2><p>A shared environment for family tools, information, resources and connected services.</p><div class="space-foot"><span><i class="dot"></i>Shared area</span><span>Coming soon</span></div></article></section>${adminPanel}<div style="display:flex;justify-content:flex-end;margin-top:28px"><button class="signout" id="logout" type="button">Sign out</button></div><script>
      async function api(path,body){const r=await fetch("https://auth.benedix.co"+path,{method:body?"POST":"GET",credentials:"include",headers:body?{"content-type":"application/json"}:{},body:body?JSON.stringify(body):undefined});const d=await r.json();if(!r.ok)throw new Error(d.error||"Request failed");return d}
      document.getElementById("logout").onclick=async()=>{try{await api("/api/logout",{});}finally{location.href="https://benedix.co"}};
      const form=document.getElementById("create");if(form){const list=document.getElementById("users"),result=document.getElementById("result"),button=document.getElementById("create-button");const load=async()=>{try{const d=await api("/api/users");list.replaceChildren();for(const u of d.users||[]){const li=document.createElement("li"),email=document.createElement("span"),role=document.createElement("span");email.textContent=u.email;role.className="user-role";role.textContent=u.role+" · "+u.status;li.append(email,role);list.append(li)}}catch(e){result.textContent=e.message}};load();form.onsubmit=async e=>{e.preventDefault();button.disabled=true;result.textContent="Creating account…";try{const d=await api("/api/users",Object.fromEntries(new FormData(form)));result.textContent="Account created: "+d.email;form.reset();await load()}catch(error){result.textContent=error.message}finally{button.disabled=false}}}
      </script>`);
    }
    return json({ service: "Benedix authentication service", status: "ok" });
  },
};
