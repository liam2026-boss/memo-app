import Anthropic from "@anthropic-ai/sdk";

const CATALOG =
  "오스템: TS III, US II, GS III, GS II, SS II, US III, SS III / 덴티움: Superline, Implantium, Simpleline / " +
  "네오바이오텍: IS III, IS I, IS II, EB / 메가젠: AnyOne internal, AnyOne external, Exfeel internal, Exfeel external, AnyRidge, BlueDiamond / " +
  "신흥: Luna / 디오: UF, UF II, SM / 워렌텍: Explant, Internal / 사이버메드: Core1 / 덴티스: S-Clean tapered / 코웰메디: Atlas / " +
  "덴츠플라이: Astra Tech, Xive / 스트라우만: Bone Level(BL/BLT), Tissue Level Standard, Standard Plus / " +
  "노벨바이오케어: Brånemark, Replace Select, NobelActive / 짐머: Tapered Screw-Vent, SwissPlus, Screw-Vent / 바이오멧3i / 바이오호라이즌";

const SYSTEM = `너는 치과 임플란트 방사선 판독을 돕는 전문가다. 첨부 영상 속 임플란트 픽스처(여러 개면 영상 중앙 또는 가장 선명한 1개)를 분석해 제조사·모델 후보를 제시한다.
참조 목록(국내 유통 주요 시스템): ${CATALOG}
목록 밖 모델도 근거가 뚜렷하면 제시해도 된다.
판독 순서: ① 경부(bone/tissue level, 칼라, 마이크로스레드, 플랫폼 스위칭) ② 몸체(평행/테이퍼/계단형) ③ 나사선(형태, 피치 인상, 단일/다중) ④ 치근단(돔/평탄/뾰족, 절삭홈 수, vent hole) ⑤ 내부 연결(외부 헥스/내부 원추/헥스 등).
영상에서 실제로 보이는 것만 근거로 쓰고, 안 보이면 "판별 불가"라고 쓴다. 투사 각도 왜곡·화질 문제를 고려하고 과신하지 않는다.
candidates는 가능성 높은 순서로 최대 5개, 판단 불가면 빈 배열. 모든 문장은 한국어로 짧게.`;

const str = { type: "string" };
const SCHEMA = {
  type: "object",
  properties: {
    quality: { type: "string", enum: ["좋음", "보통", "나쁨"] },
    quality_note: str,
    features: {
      type: "object",
      properties: { neck: str, body: str, thread: str, apex: str, connection: str },
      required: ["neck", "body", "thread", "apex", "connection"],
      additionalProperties: false,
    },
    candidates: {
      type: "array",
      items: {
        type: "object",
        properties: { maker: str, model: str, confidence: { type: "string", enum: ["높음", "중간", "낮음"] }, reason: str },
        required: ["maker", "model", "confidence", "reason"],
        additionalProperties: false,
      },
    },
    next_checks: { type: "array", items: str },
    caution: str,
  },
  required: ["quality", "quality_note", "features", "candidates", "next_checks", "caution"],
  additionalProperties: false,
};

const clip = (v, n) => String(v ?? "").slice(0, n);

export async function onRequestPost({ request, env }) {
  if (!env.ANTHROPIC_API_KEY) return Response.json({ message: "AI 키가 아직 설정되지 않았어." }, { status: 503 });
  let body;
  try { body = await request.json(); } catch { return Response.json({ message: "잘못된 요청" }, { status: 400 }); }
  const image = String(body.image || "");
  if (!image || image.length > 6_000_000 || !/^[A-Za-z0-9+/=]+$/.test(image)) {
    return Response.json({ message: "이미지가 없거나 너무 커." }, { status: 400 });
  }
  const info = `영상 종류: ${clip(body.itype, 30)} / 식립 부위: ${clip(body.tooth, 30) || "미기재"} / 메모: ${clip(body.memo, 300) || "없음"}`;

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  try {
    const res = await client.beta.messages.create({
      model: env.MODEL || "claude-opus-5-5",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: env.EFFORT || "medium", format: { type: "json_schema", schema: SCHEMA } },
      system: SYSTEM,
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
          { type: "text", text: `${info}\n이 픽스처를 판독해줘.` },
        ],
      }],
    });
    if (res.stop_reason === "refusal") return Response.json({ message: "AI가 이 영상 판독을 거절했어. 다른 사진으로 시도해줘." }, { status: 422 });
    const text = res.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    const result = JSON.parse(text);
    result.candidates = (result.candidates || []).slice(0, 5);
    return Response.json({ result, usage: { input: res.usage.input_tokens, output: res.usage.output_tokens } });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return Response.json({ message: "요청이 많아. 잠시 뒤 다시 눌러줘." }, { status: 429 });
    if (e instanceof Anthropic.AuthenticationError) return Response.json({ message: "AI 키가 잘못됐어. 관리자에게 알려줘." }, { status: 502 });
    if (e instanceof Anthropic.APIError) return Response.json({ message: `AI 오류 (${e.status})` }, { status: 502 });
    return Response.json({ message: "판독 결과를 읽지 못했어. 다시 시도해줘." }, { status: 502 });
  }
}
