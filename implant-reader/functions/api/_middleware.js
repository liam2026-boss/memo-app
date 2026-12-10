// Every /api/* request must come through Cloudflare Access.
// We verify the Access JWT ourselves (signature + audience + expiry) so the
// API stays locked even if Access is misconfigured or not yet set up.

let certCache = { at: 0, keys: [] };

const b64urlToBytes = (s) => {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
};
const b64urlToJson = (s) => JSON.parse(new TextDecoder().decode(b64urlToBytes(s)));

async function getKeys(team) {
  if (Date.now() - certCache.at < 10 * 60 * 1000 && certCache.keys.length) return certCache.keys;
  const r = await fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!r.ok) throw new Error("certs fetch failed");
  const { keys } = await r.json();
  certCache = { at: Date.now(), keys };
  return keys;
}

async function verify(token, env) {
  const [h, p, s] = token.split(".");
  if (!h || !p || !s) return null;
  const header = b64urlToJson(h);
  const payload = b64urlToJson(p);
  const jwk = (await getKeys(env.ACCESS_TEAM_DOMAIN)).find((k) => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlToBytes(s), new TextEncoder().encode(`${h}.${p}`));
  if (!ok) return null;
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes(env.ACCESS_AUD)) return null;
  if (payload.exp && payload.exp * 1000 < Date.now()) return null;
  return payload.email || null;
}

export async function onRequest(context) {
  const { request, env } = context;
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) {
    return Response.json({ error: "locked", message: "접속 보호(Cloudflare Access)가 아직 설정되지 않았어." }, { status: 503 });
  }
  const token = request.headers.get("cf-access-jwt-assertion");
  let email = null;
  try { if (token) email = await verify(token, env); } catch { email = null; }
  if (!email) return Response.json({ error: "unauthorized", message: "로그인이 필요해. 페이지를 새로고침해줘." }, { status: 401 });
  context.data.email = email.toLowerCase();
  return context.next();
}
