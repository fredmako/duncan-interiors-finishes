export interface Env {
  DB: D1Database;
  ACCESS_TEAM_DOMAIN: string;
  ACCESS_AUD: string;
  ADMIN_EMAILS: string;
}

type AccessClaims = { email?: string; aud?: string[]; iss?: string; exp?: number; };

async function verifyAccess(request: Request, env: Env): Promise<AccessClaims | null> {
  const assertion = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!assertion || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return null;
  const [header, payload, signature] = assertion.split(".");
  if (!header || !payload || !signature) return null;
  try {
    const decode = (value: string) => JSON.parse(atob(value.replace(/-/g,"+").replace(/_/g,"/")));
    const claims = decode(payload) as AccessClaims;
    if (claims.iss !== `https://${env.ACCESS_TEAM_DOMAIN}`) return null;
    if (!Array.isArray(claims.aud) || !claims.aud.includes(env.ACCESS_AUD)) return null;
    if (typeof claims.exp !== "number" || claims.exp * 1000 <= Date.now()) return null;
    const keysResponse = await fetch(`https://${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`);
    if (!keysResponse.ok) return null;
    const jwks = await keysResponse.json() as { keys?: JsonWebKey[] };
    const key = jwks.keys?.find(k => k.kid === (decode(header) as {kid?:string}).kid);
    if (!key) return null;
    const cryptoKey = await crypto.subtle.importKey("jwk",key,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
    const data = new TextEncoder().encode(header+"."+payload);
    const sig = Uint8Array.from(atob(signature.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
    if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",cryptoKey,sig,data)) return null;
    return claims;
  } catch { return null; }
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/health") return json({ok:true,service:"duncan-admin-api"});
    if (!url.pathname.startsWith("/api/admin/")) return json({error:"Not found"},404);
    if (request.method !== "GET") return json({error:"Method not allowed"},405);
    const identity = await verifyAccess(request,env);
    if (!identity?.email) return json({error:"Administrator authentication required"},401);
  const allowed = (env.ADMIN_EMAILS || "").split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
  if (!allowed.includes(identity.email.toLowerCase())) return json({error:"Administrator identity is not allowlisted"},403);
    const overview = await env.DB.batch([
      env.DB.prepare("SELECT COUNT(*) AS count FROM enquiries WHERE status IN ('new','contacted','quoted')"),
      env.DB.prepare("SELECT COUNT(*) AS count FROM projects WHERE is_published = 1"),
      env.DB.prepare("SELECT COUNT(*) AS count FROM admin_audit WHERE created_at >= datetime('now','-30 days')")
    ]);
    if (url.pathname === "/api/admin/overview") {
      return json({openEnquiries:overview[0].results?.[0]?.count ?? 0,publishedProjects:overview[1].results?.[0]?.count ?? 0,recentActivity:overview[2].results?.[0]?.count ?? 0});
    }
    if (url.pathname === "/api/admin/enquiries") {
      const rows = await env.DB.prepare("SELECT id,name,phone,email,service,message,status,admin_notes,created_at,updated_at FROM enquiries ORDER BY created_at DESC LIMIT 100").all();
      return json({items:rows.results ?? []});
    }
    return json({error:"Not found"},404);
  }
};