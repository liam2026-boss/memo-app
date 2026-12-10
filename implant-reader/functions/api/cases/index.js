const clip = (v, n) => String(v ?? "").slice(0, n);

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    "SELECT * FROM cases ORDER BY at DESC LIMIT 500"
  ).all();
  return Response.json({
    cases: results.map((r) => ({ ...r, cands: JSON.parse(r.cands || "[]"), features: JSON.parse(r.features || "{}") })),
  });
}

export async function onRequestPost({ request, env, data }) {
  let b;
  try { b = await request.json(); } catch { return Response.json({ message: "잘못된 요청" }, { status: 400 }); }
  const id = "c" + Date.now().toString(36) + crypto.randomUUID().slice(0, 6);
  const cands = (Array.isArray(b.cands) ? b.cands : []).slice(0, 5).map((x) => ({
    maker: clip(x.maker, 60), model: clip(x.model, 80), confidence: clip(x.confidence, 10),
  }));
  const f = b.features || {};
  const features = Object.fromEntries(["neck", "body", "thread", "apex", "connection"].map((k) => [k, clip(f[k], 300)]));
  await env.DB.prepare(
    "INSERT INTO cases (id, by_email, at, itype, tooth, memo, quality, cands, features) VALUES (?,?,?,?,?,?,?,?,?)"
  ).bind(id, data.email, Date.now(), clip(b.itype, 30), clip(b.tooth, 30), clip(b.memo, 300), clip(b.quality, 10),
    JSON.stringify(cands), JSON.stringify(features)).run();
  return Response.json({ id });
}
