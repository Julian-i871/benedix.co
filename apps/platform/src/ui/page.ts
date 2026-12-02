/**
 * Shared HTML shell for authenticated Benedix platform pages.
 * Kept separate from identity/session logic so the UI can be migrated
 * independently without changing authentication behavior.
 */
export type PlatformUiConfig = { apiBase?: string; logoutRedirect?: string };

export function page(title: string, body: string, sectionLabel = "Home", config: PlatformUiConfig = {}) {
  const apiBase = config.apiBase ?? "https://auth.benedix.co";
  const logoutRedirect = config.logoutRedirect ?? "https://benedix.co";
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
  </style></head><body><header><div class="brand-wrap"><a class="brand" href="https://benedix.co" aria-label="Benedix start page"><picture><source srcset="https://benedix.co/assets/brand/logo-light-600px.svg" media="(prefers-color-scheme: light)"><img class="brand-logo" src="https://benedix.co/assets/brand/logo-dark-600px.svg" alt=""></picture><span class="brand-word">BENE<span>D</span>IX</span></a><span class="page-context">${sectionLabel}</span></div><div class="header-actions"><a class="signout home-button" href="/" aria-label="Home on this domain">Home</a><button class="signout" id="logout" type="button">Sign out</button></div></header><main>${body}</main><footer class="footer"><span>© ${new Date().getFullYear()} BENEDIX</span><span>INDEPENDENT BY DESIGN.</span></footer><script>document.getElementById("logout")?.addEventListener("click",async()=>{try{await fetch("${apiBase}/api/logout",{method:"POST",credentials:"include"})}finally{location.href="${logoutRedirect}"}})</script></body></html>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
