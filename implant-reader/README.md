# 임플란트 픽스처 판독 도우미 (Cloudflare 버전)

치과 방사선 사진에서 임플란트 픽스처를 골라 올리면 AI가 제조사·모델 후보 5개와 근거를 보여주고,
동료들이 판독 사례와 실제 정답을 함께 쌓는 웹앱.

## 구성

| 부분 | 위치 | 역할 |
|---|---|---|
| 화면 | `public/index.html` | Cloudflare Pages 정적 페이지 |
| 인증 | `functions/api/_middleware.js` | Cloudflare Access JWT 검증. 설정 전엔 API 전체 잠김 |
| AI 판독 | `functions/api/analyze.js` | Anthropic API 호출 (기본 `claude-opus-5-5`) |
| 사례 DB | `functions/api/cases/*` + `schema.sql` | Cloudflare D1 |

## 대시보드에서 설정할 값 (Pages 프로젝트 → Settings → Variables and Secrets)

| 이름 | 종류 | 값 |
|---|---|---|
| `ANTHROPIC_API_KEY` | Secret | console.anthropic.com 에서 발급한 키 |
| `ACCESS_TEAM_DOMAIN` | Text | 예: `myteam.cloudflareaccess.com` |
| `ACCESS_AUD` | Text | Access 애플리케이션의 Application Audience (AUD) 태그 |

`MODEL`, `EFFORT` 는 `wrangler.toml` 에서 바꿀 수 있음 (예: 비용 절감 시 `claude-sonnet-5-5`).

## Cloudflare Access (동료 로그인)

1. Zero Trust → Access → Applications → Add → Self-hosted
2. 도메인: `implant-reader.pages.dev` (와 `*.implant-reader.pages.dev`)
3. Policy: Allow → Emails 에 동료 이메일 추가 (또는 Emails ending in 으로 도메인 전체)
4. 로그인 방식: One-time PIN (이메일 인증코드)
5. 만든 앱의 AUD 태그를 `ACCESS_AUD` 에 넣기

## 배포

```bash
npm install
npx wrangler d1 create implant-reader          # 나온 database_id 를 wrangler.toml 에 입력
npx wrangler d1 execute implant-reader --remote --file schema.sql
npx wrangler pages deploy
```
