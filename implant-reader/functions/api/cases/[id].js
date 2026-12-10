export async function onRequestPatch({ request, env, params, data }) {
  let b;
  try { b = await request.json(); } catch { return Response.json({ message: "잘못된 요청" }, { status: 400 }); }
  const truth = String(b.truth || "").trim().slice(0, 100);
  const hit = String(b.hit || "");
  if (!truth || !["1", "5", "0"].includes(hit)) return Response.json({ message: "모델명과 적중 여부를 입력해줘." }, { status: 400 });
  const r = await env.DB.prepare("UPDATE cases SET truth=?, hit=?, vby=?, vat=? WHERE id=?")
    .bind(truth, hit, data.email, Date.now(), params.id).run();
  if (!r.meta.changes) return Response.json({ message: "사례를 찾을 수 없어." }, { status: 404 });
  return Response.json({ ok: true });
}

export async function onRequestDelete({ env, params, data }) {
  const r = await env.DB.prepare("DELETE FROM cases WHERE id=? AND by_email=?").bind(params.id, data.email).run();
  if (!r.meta.changes) return Response.json({ message: "본인이 저장한 사례만 삭제할 수 있어." }, { status: 403 });
  return Response.json({ ok: true });
}
