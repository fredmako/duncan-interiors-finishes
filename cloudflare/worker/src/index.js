const decoder = value => JSON.parse(atob(value.replace(/-/g, "+").replace(/_/g, "/")));
async function verifyAccess(request, env) {
  const assertion=request.headers.get("Cf-Access-Jwt-Assertion");
  if(!assertion||!env.ACCESS_TEAM_DOMAIN||!env.ACCESS_AUD)return null;
  const parts=assertion.split(".");if(parts.length!==3)return null;
  const [h,p,s]=parts;
  try{
    const header=decoder(h),claims=decoder(p),now=Math.floor(Date.now()/1000);
    if(header.alg!=="RS256"||typeof header.kid!=="string"||claims.iss!==`https://${env.ACCESS_TEAM_DOMAIN}`)return null;
    if(!Array.isArray(claims.aud)||!claims.aud.includes(env.ACCESS_AUD)||typeof claims.exp!=="number"||claims.exp<=now)return null;
    if(typeof claims.nbf==="number"&&claims.nbf>now)return null;
    const response=await fetch(`https://${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`);if(!response.ok)return null;
    const jwks=await response.json(),key=jwks.keys?.find(k=>k.kid===header.kid);if(!key)return null;
    const cryptoKey=await crypto.subtle.importKey("jwk",key,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
    const sig=Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
    return await crypto.subtle.verify("RSASSA-PKCS1-v1_5",cryptoKey,sig,new TextEncoder().encode(h+"."+p))?claims:null;
  }catch{return null;}
}
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});
async function serveAsset(request,env){
  const url=new URL(request.url);if(url.pathname==="/")url.pathname="/index.html";
  const response=await env.ASSETS.fetch(new Request(url.toString(),request));
  if(response.status===404)return new Response("Not found",{status:404,headers:{"cache-control":"no-store"}});
  const headers=new Headers(response.headers);headers.set("cache-control","private, no-store");headers.set("x-content-type-options","nosniff");headers.set("referrer-policy","strict-origin-when-cross-origin");headers.set("x-frame-options","DENY");headers.set("content-security-policy","frame-ancestors 'none'; base-uri 'self'; object-src 'none'");
  return new Response(response.body,{status:response.status,headers});
}
export default {async fetch(request,env){
  const url=new URL(request.url);if(url.pathname==="/api/health")return json({ok:true,service:"duncan-admin"});
  if(request.method!=="GET"&&request.method!=="HEAD")return json({error:"Method not allowed"},405);
  const identity=await verifyAccess(request,env);if(!identity?.email)return json({error:"Administrator authentication required"},401);
  const allowed=(env.ADMIN_EMAILS||"").split(",").map(v=>v.trim().toLowerCase()).filter(Boolean);
  if(!allowed.includes(identity.email.toLowerCase()))return json({error:"Administrator identity is not allowlisted"},403);
  if(!url.pathname.startsWith("/api/"))return serveAsset(request,env);
  try{
    if(url.pathname==="/api/admin/overview"){
      const r=await env.DB.batch([env.DB.prepare("SELECT COUNT(*) AS count FROM enquiries WHERE status IN ('new','contacted','quoted')"),env.DB.prepare("SELECT COUNT(*) AS count FROM projects WHERE is_published=1"),env.DB.prepare("SELECT COUNT(*) AS count FROM admin_audit WHERE created_at>=datetime('now','-30 days')")]);
      return json({openEnquiries:r[0].results?.[0]?.count??0,publishedProjects:r[1].results?.[0]?.count??0,recentActivity:r[2].results?.[0]?.count??0});
    }
    if(url.pathname==="/api/admin/enquiries"){const r=await env.DB.prepare("SELECT id,name,phone,email,service,message,status,admin_notes,created_at,updated_at FROM enquiries ORDER BY created_at DESC LIMIT 100").all();return json({items:r.results??[]});}
    if(url.pathname==="/api/admin/projects"){const r=await env.DB.prepare("SELECT id,title,slug,category,summary,location,is_featured,is_published,display_order,created_at,updated_at FROM projects ORDER BY display_order,created_at DESC LIMIT 100").all();return json({items:r.results??[]});}
    return json({error:"Not found"},404);
  }catch{return json({error:"Admin data unavailable"},503);}
}};