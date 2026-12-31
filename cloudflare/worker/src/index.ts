export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ACCESS_TEAM_DOMAIN: string;
  ACCESS_AUD: string;
  ADMIN_EMAILS: string;
}

type AccessClaims = { email?: string; aud?: string[]; iss?: string; exp?: number; nbf?: number; };
const decoder = (value: string) => JSON.parse(atob(value.replace(/-/g, "+").replace(/_/g, "/"))) as Record<string, unknown>;

async function verifyAccess(request: Request, env: Env): Promise<AccessClaims | null> {
  const assertion = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!assertion || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return null;
  const parts = assertion.split(".");
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, signaturePart] = parts;
  try {
    const header = decoder(headerPart);
    const claims = decoder(payloadPart) as AccessClaims;
    const now = Math.floor(Date.now() / 1000);
    if (header.alg !== "RS256" || typeof header.kid !== "string") return null;
    if (claims.iss !== `https://${env.ACCESS_TEAM_DOMAIN}`) return null;
    if (!Array.isArray(claims.aud) || !claims.aud.includes(env.ACCESS_AUD)) return null;
    if (typeof claims.exp !== "number" || claims.exp <= now) return null;
    if (typeof claims.nbf === "number" && claims.nbf > now) return null;
    const response = await fetch(`https://${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`);
    if (!response.ok) return null;
    const jwks = await response.json() as { keys?: JsonWebKey[] };
    const key = jwks.keys?.find(candidate => (candidate as JsonWebKey & { kid?: string }).kid === header.kid);
    if (!key) return null;
    const cryptoKey = await crypto.subtle.importKey("jwk", key, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const signature = Uint8Array.from(atob(signaturePart.replace(/-/g, "+").replace(/_/g, "/")), char => char.charCodeAt(0));
    const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", cryptoKey, signature, new TextEncoder().encode(`${headerPart}.${payloadPart}`));
    return valid ? claims : null;
  } catch { return null; }
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}

async function serveAsset(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname === "/") url.pathname = "/index.html";
  const assetRequest = new Request(url.toString(), request);
  const response = await env.ASSETS.fetch(assetRequest);
  if (response.status === 404) return new Response("Not found", { status: 404, headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" } });
  const headers = new Headers(response.headers);
  headers.set("cache-control", "private, no-store");
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "strict-origin-when-cross-origin");
  headers.set("x-frame-options", "DENY");
  headers.set("content-security-policy", "frame-ancestors 'none'; base-uri 'self'; object-src 'none'");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/health") return json({ ok: true, service: "duncan-admin" });
    if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "Method not allowed" }, 405);
    const identity = await verifyAccess(request, env);
    if (!identity?.email) return json({ error: "Administrator authentication required" }, 401);
    const allowed = (env.ADMIN_EMAILS || "").split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
    if (!allowed.includes(identity.email.toLowerCase())) return json({ error: "Administrator identity is not allowlisted" }, 403);
    if (!url.pathname.startsWith("/api/")) return serveAsset(request, env);
    if (url.pathname === "/api/admin/overview") {
      try {
        const results = await env.DB.batch([
          env.DB.prepare("SELECT COUNT(*) AS count FROM enquiries WHERE status IN ('new','contacted','quoted')"),
          env.DB.prepare("SELECT COUNT(*) AS count FROM projects WHERE is_published = 1"),
          env.DB.prepare("SELECT COUNT(*) AS count FROM admin_audit WHERE created_at >= datetime('now','-30 days')")
        ]);
        return json({ openEnquiries: results[0].results?.[0]?.count ?? 0, publishedProjects: results[1].results?.[0]?.count ?? 0, recentActivity: results[2].results?.[0]?.count ?? 0 });
      } catch { return json({ error: "Dashboard data unavailable" }, 503); }
    }
    if (url.pathname === "/api/admin/enquiries") {
      try {
        const rows = await env.DB.prepare("SELECT id,name,phone,email,service,message,status,admin_notes,created_at,updated_at FROM enquiries ORDER BY created_at DESC LIMIT 100").all();
        return json({ items: rows.results ?? [] });
      } catch { return json({ error: "Enquiries unavailable" }, 503); }
    }
    if (url.pathname === "/api/admin/projects") {
      try {
        const rows = await env.DB.prepare("SELECT id,title,slug,category,summary,location,is_featured,is_published,display_order,created_at,updated_at FROM projects ORDER BY display_order,created_at DESC LIMIT 100").all();
        return json({ items: rows.results ?? [] });
      } catch { return json({ error: "Projects unavailable" }, 503); }
    }
    return json({ error: "Not found" }, 404);
  }
};
