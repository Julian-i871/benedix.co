import { page, type PlatformUiConfig } from "./page";

type PlatformUser = {
  email: string;
  role: "admin" | "user";
};

function escapeHtml(value: string) {
  const entities: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;",
  };
  return value.replace(/[&<>"']/g, (char) => entities[char] || char);
}

export function renderUserCreationPage(config: PlatformUiConfig = {}) {
  return page("User Creation", `<section class="welcome"><div class="eyebrow">Administrator access</div><h1>Create <span class="welcome-name">User.</span></h1><p class="welcome-sub">Create a new Benedix account. Only @benedix.co email addresses are accepted.</p></section><section class="admin-panel"><form id="create"><div class="form-grid"><div class="field"><label for="new-email">Email address</label><input id="new-email" name="email" type="email" placeholder="name@benedix.co" required></div><div class="field"><label for="new-password">Temporary password</label><input id="new-password" name="password" type="password" minlength="14" autocomplete="new-password" placeholder="At least 14 characters" required></div><button class="primary" id="create-button" type="submit">Create account</button></div></form><p id="result" class="message" role="status" aria-live="polite"></p></section><script>
    async function createUser(body){const r=await fetch("${config.apiBase ?? "https://auth.benedix.co"}/api/users",{method:"POST",credentials:"include",headers:{"content-type":"application/json"},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw new Error(d.error||"Request failed");return d}
    const form=document.getElementById("create"),result=document.getElementById("result"),button=document.getElementById("create-button");
    form.onsubmit=async e=>{e.preventDefault();button.disabled=true;result.textContent="Creating account…";try{const d=await createUser(Object.fromEntries(new FormData(form)));result.textContent="Account created: "+d.email;form.reset()}catch(error){result.textContent=error.message}finally{button.disabled=false}};
  </script>`, "User Creation", config);
}

export function renderUserOverviewPage(config: PlatformUiConfig = {}) {
  return page("User Overview", `<section class="welcome"><div class="eyebrow">Administrator access</div><h1>User <span class="welcome-name">Overview.</span></h1><p class="welcome-sub">Accounts currently registered on the Benedix platform.</p></section><section class="admin-panel"><ul id="users" class="user-list" aria-live="polite"></ul><p id="user-error" class="message" role="status" aria-live="polite"></p></section><script>
    async function loadUsers(){const list=document.getElementById("users"),error=document.getElementById("user-error");try{const r=await fetch("https://auth.benedix.co/api/users",{credentials:"include"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Request failed");list.replaceChildren();for(const u of d.users||[]){const li=document.createElement("li"),email=document.createElement("span"),role=document.createElement("span");email.textContent=u.email;role.className="user-role";role.textContent=u.role+" · "+u.status;li.append(email,role);list.append(li)}}catch(e){error.textContent=e.message}}
    loadUsers();
  </script>`, "User Overview", config);
}

export function renderHomePage(user: PlatformUser, config: PlatformUiConfig = {}) {
  const displayName = user.role === "admin" ? "Admin" : user.email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
  const safeName = escapeHtml(displayName);
  const safeEmail = escapeHtml(user.email);
  const adminPanel = user.role === "admin" ? `<section class="section" aria-labelledby="admin-title"><div class="section-head"><h2 class="section-title" id="admin-title">Admin Tools</h2><span class="section-kicker">ADMINISTRATOR ACCESS</span></div><div class="app-grid"><a class="app-card" href="/admin-user-creation"><span class="app-icon">＋</span><span class="app-name">Create User</span><span class="app-description">Create a new Benedix account.</span></a><a class="app-card" href="/admin-user-overview"><span class="app-icon">▤</span><span class="app-name">User Overview</span><span class="app-description">View all registered platform accounts.</span></a></div></section>` : "";
  return page("Home", `<section class="welcome"><div class="eyebrow">Your digital home</div><h1>Welcome, <span class="welcome-name">${safeName}.</span></h1><p class="welcome-sub">${safeEmail}</p></section>${adminPanel}<section class="section" aria-labelledby="personal-title"><div class="section-head"><h2 class="section-title" id="personal-title">Personal Apps</h2><span class="section-kicker">YOUR PRIVATE SPACE</span></div><div class="app-grid"><a class="app-card" href="#" aria-disabled="true"><span class="app-icon">◈</span><span class="app-name">Personal Dashboard</span><span class="app-description">Your personal overview and everyday workspace.</span><span class="app-status">Coming soon</span></a><a class="app-card" href="#" aria-disabled="true"><span class="app-icon">▤</span><span class="app-name">Files</span><span class="app-description">Your documents and personal file library.</span><span class="app-status">Coming soon</span></a><a class="app-card" href="#" aria-disabled="true"><span class="app-icon">✧</span><span class="app-name">Projects</span><span class="app-description">A central place for your ideas and ongoing work.</span><span class="app-status">Coming soon</span></a></div></section><section class="section" aria-labelledby="family-title"><div class="section-head"><h2 class="section-title" id="family-title">Family Apps</h2><span class="section-kicker">SHARED SPACE</span></div><div class="app-grid"><a class="app-card" href="#" aria-disabled="true"><span class="app-icon">⌂</span><span class="app-name">Family Dashboard</span><span class="app-description">Shared family information and useful shortcuts.</span><span class="app-status">Coming soon</span></a><a class="app-card" href="#" aria-disabled="true"><span class="app-icon">▧</span><span class="app-name">Family Files</span><span class="app-description">Shared documents and resources.</span><span class="app-status">Coming soon</span></a></div></section>`, "Home", config);
}

export function renderPreviewLoginPage(config: PlatformUiConfig = {}) {
  return page("Preview Sign In", `<section class="welcome"><div class="eyebrow">Private preview environment</div><h1>Sign in to <span class="welcome-name">Benedix.</span></h1><p class="welcome-sub">This isolated environment uses test accounts and a separate preview database.</p></section><section class="admin-panel" style="max-width:520px"><form id="preview-login"><div class="form-grid" style="grid-template-columns:1fr"><div class="field"><label for="preview-email">Email address</label><input id="preview-email" name="email" type="email" autocomplete="username" required></div><div class="field"><label for="preview-password">Password</label><input id="preview-password" name="password" type="password" autocomplete="current-password" required></div><button class="primary" type="submit">Sign in</button></div></form><p id="preview-result" class="message" role="status" aria-live="polite"></p></section><script>
const f=document.getElementById("preview-login"),m=document.getElementById("preview-result"),b=f.querySelector("button");
f.onsubmit=async e=>{e.preventDefault();b.disabled=true;m.textContent="Signing in…";try{const r=await fetch("/api/login",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(f)))});const d=await r.json();if(!r.ok)throw new Error(d.error||"Sign in failed");location.href="/"}catch(x){m.textContent=x.message}finally{b.disabled=false}};
</script>`, "Preview", config);
}
