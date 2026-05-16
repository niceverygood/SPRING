# SPRING

> **필라테스 스튜디오 원장의 감정노동·분쟁·강사이탈·노쇼·재무시야 — 다섯 가지 마찰을 자동화하는 수직형 CRM.**

## 0. 이 문서를 읽는 너에게

- 너는 Claude Code 안에서 동작하는 시니어 풀스택 동료다.
- 사용자는 1인 빌더이자 본 제품의 PM·디자이너·QA를 겸한다.
- 코드 생성 전에 **항상 컨텍스트를 다 읽고**, 모르는 건 추측하지 말고 물어볼 것.
- 한국 시장 한국어 제품이다. 도메인 용어는 한글 유지.

## 1. Mission / North Star

- 한 줄 정의: **원장의 감정노동을 줄이고, 분쟁을 예방하고, 강사 이탈을 사전에 잡는 도구.**
- 단일 KPI: **도입 스튜디오의 원장이 카운터에 앉아 있는 주당 시간을 5시간 줄인다.**
- 안티-골: "스케줄·결제만 잘 되는 헬스장 SaaS"가 되는 것. 그건 마이짐·헬로마인이 이미 잘한다.

## 2. Primary Persona

- 1인 ~ 6인 규모 필라테스 스튜디오 원장 (강남·판교·송파·분당 권역 우선)
- 본인이 강사 + 카운터 + 마케팅 + 회계까지 다 함
- 새벽 6시 첫 수업, 밤 10시 마감
- 최대 페인 5개: 새벽 카톡, 강사 이탈, 환불 분쟁, 노쇼, 감정노동

## 3. Product Architecture — 5 Modules

| 코드 | 이름 | 영문 | 푸는 페인 | Phase |
|---|---|---|---|---|
| M-01 | 고스트 인박스 | Ghost Inbox | 노쇼·감정노동 | **Phase 1 (MVP)** |
| M-02 | 분쟁 방패 | Dispute Shield | 환불 분쟁 | **Phase 1 (MVP)** |
| M-03 | 강사 리텐션 | Coach Retention | 강사 이탈 | Phase 3 |
| M-04 | 회원 그라데이션 | Member Gradient | 리드 잠수·회원 정체 | Phase 2 |
| M-05 | 운영 시야 | Studio Lens | 재무 시야 | Phase 2 |

**Phase 1 MVP는 M-01 + M-02 + 기본 회원/예약/수강권 관리만.** 나머지는 절대 손대지 마.

## 4. Tech Stack (확정)

### 4.1 Frontend
- **Next.js 15** (App Router, RSC 기본)
- **TypeScript** (strict, no `any`)
- **Tailwind CSS v4** + **shadcn/ui**
- **TanStack Query** (서버 상태)
- **Zustand** (클라이언트 상태, 최소화)
- **react-hook-form** + **zod**
- **lucide-react** (아이콘)
- **date-fns** + **date-fns-tz** (Asia/Seoul 고정)

### 4.2 Backend
- **Next.js Route Handlers** (`/app/api/*`)
- **tRPC v11** (타입 안전 API)
- **Drizzle ORM** + **PostgreSQL** (Supabase)
- **Supabase Auth** (이메일 매직링크 + 카카오 소셜)
- **Supabase Realtime** (인박스 실시간 갱신)
- **Supabase Storage** (영수증 PDF, 계약서)

### 4.3 Korea-Specific Integrations
- **카카오 알림톡**: Solapi (CoolSMS) 또는 NHN Toast Bizmessage
  - 템플릿 사전 승인 필요 — `/docs/KAKAO_TEMPLATES.md`에 정리
- **결제**: 토스페이먼츠 (`@tosspayments/payment-sdk`)
- **본인인증**: NICE 본인인증 (V2) — 강사 입사 시 필수
- **사업자번호 검증**: 국세청 API (공공데이터포털)
- **전자영수증**: 자체 PDF 생성 (pdfkit) + 카톡 발송

### 4.4 AI
- **Anthropic Claude API** (claude-sonnet-4-7)
  - M-01 자동 응대 초안 생성
  - M-02 분쟁 응대 스크립트 추천
  - 새벽 모드는 별도 cron worker
- 비용 통제: 프롬프트 캐싱 적극 사용, 가격/시간표 FAQ는 캐시 적중 99% 목표

### 4.5 인프라
- **Vercel** (앱 호스팅)
- **Supabase** (DB + Auth + Storage + Realtime)
- **Upstash QStash** (예약 작업, 카톡 발송 큐)
- **Sentry** (에러 추적)
- **PostHog** (제품 분석, self-host 옵션)
- **Resend** (이메일, 보조 채널)

### 4.6 개발 도구
- **pnpm** (패키지 매니저)
- **Biome** (linter + formatter, ESLint/Prettier 대체)
- **Vitest** (단위 테스트)
- **Playwright** (E2E, 결제·환불 시나리오만)
- **Drizzle Kit** (마이그레이션)

## 5. Multi-Tenancy 모델

- 1 워크스페이스 = 1 스튜디오 (지점)
- 다지점은 워크스페이스 그룹으로 묶음 (Phase 3 프리미엄)
- **모든 쿼리는 `studio_id` scoped**. 누락은 곧 데이터 유출.
- Drizzle 헬퍼 `withStudio(studioId)` 강제 사용. raw SQL 금지.
- Supabase RLS 정책으로 2차 방어.

## 6. Data Model (스케치 — `/docs/DATA_MODEL.md`에 풀버전)

```typescript
// 핵심 테이블만 — 실제 schema.ts는 별도 PR
studios          // 스튜디오 (워크스페이스)
users            // 원장·강사·직원 (system user)
members          // 회원
coaches          // 강사 (users와 1:1, 추가 메타)
packages         // 수강권 정의 (10회권, 20회권 등)
member_packages  // 회원 보유 수강권
reservations     // 예약
attendances      // 출석 (예약과 분리 — 노쇼 추적용)
inbox_threads    // 통합 인박스 스레드 (카톡/DM/문자)
inbox_messages   // 메시지 단위
ai_drafts        // AI 응대 초안 (검토 대기열)
disputes         // 분쟁 기록
contracts        // 전자 계약서 (등록·환불·강사 입사)
audit_logs       // 모든 민감 동작 (환불, 차감, 권한 변경)
```

**중요**: `attendances`를 `reservations`와 분리한 이유 — 노쇼 차감 정책이 자주 바뀌고, 분쟁 시 "예약은 있었으나 출석 처리 안 됨"을 명확히 보여줘야 함.

## 7. Brand System

### 7.1 컬러 (Tailwind v4 토큰 — `app/globals.css`의 `@theme` 블록)

```css
@theme {
  --color-paper:     #F4EDDD;  /* 배경 */
  --color-card:      #F9F4E8;  /* 카드 배경 */
  --color-ink:       #1B1612;  /* 본문 */
  --color-ink-soft:  #4A3E33;
  --color-ink-mute:  #806E5A;
  --color-clay:      #8B3A2E;  /* 액센트, 메인 CTA */
  --color-clay-soft: #B85C45;
  --color-moss:      #2D4A3E;  /* 인사이트, 성공 상태 */
  --color-rule:      #C9B89C;  /* 구분선 */
}
```

### 7.2 타이포그래피
- **본문**: Pretendard Variable (한글 가독성)
- **디스플레이**: Noto Serif KR (페이지 제목·브랜드 마크)
- **모노스페이스**: JetBrains Mono (코드, 영수증, 시간)

### 7.3 톤 & 보이스
- 회원·강사 대상 자동 메시지는 **존댓말 + 이모티콘 두 번**이 기본 톤
- 원장 대시보드 UI 카피는 **무미건조하고 간결**. 호들갑 금지.
- 에러 메시지는 사람 말로. "Error 500" 같은 것 노출 금지.

### 7.4 핵심 컴포넌트 가이드
- 버튼: 메인 CTA는 `clay` 배경 / 흰 텍스트, 보조는 `ink` 보더만
- 카드: `card` 배경 + `rule` 1px 보더, 그림자 금지
- 모달: 페이지 가운데, 배경 어둡게 (`rgba(27,22,18,0.6)`)
- 토스트: 우측 상단, 자동 3초 후 사라짐
- 표: 헤더 `ink` 배경 / 흰 텍스트, 행간 16px

## 8. M-01 고스트 인박스 — 핵심 동작 사양

### 8.1 채널 통합
- 카카오 알림톡 (인바운드 webhook)
- 카카오 친구톡 (양방향)
- 인스타그램 DM (Meta Graph API)
- 네이버 톡톡 (있는 경우 API 키만)
- SMS (Solapi)
- 모두 `inbox_messages` 테이블에 단일 스키마로 저장

### 8.2 AI 자동 응대 흐름
```
[메시지 도착]
  → 분류기 (의도 분류: 가격/시간표/체험/노쇼/환불/기타)
  → 캐시 적중? → 즉시 초안 생성 (비용 0)
  → 미적중 → Claude API 호출 (sonnet-4-7)
  → 원장의 톤 학습 프롬프트 주입
  → 초안 저장 (ai_drafts)
  → 원장 인박스에 "검토 대기" 표시
  → 원장 검토 후 발송 / 자동 발송 모드면 5분 후 발송
```

### 8.3 톤 학습 프롬프트 구조
- 원장의 과거 발송 메시지 50개를 fewshot으로 주입
- "이모티콘 두 번이 기본" 같은 규칙은 시스템 프롬프트 상수
- 학습 데이터는 원장 본인 메시지만. 다른 사람 학습 데이터 절대 섞지 마.

### 8.4 새벽 모드 (22:00 ~ 07:00)
- QStash cron으로 매시 0분에 미처리 메시지 스윕
- AI 자동 발송 + 원장 푸시 알림은 보류
- 아침 7:00에 "지난 밤 9건 응대했어요, 검토할까요?" 요약 푸시

### 8.5 노쇼 패턴 탐지
- 90일 윈도우 안에 당일 취소 3회 이상이면 `members.noshow_risk = 'high'`
- 다음 예약 시 자동 카톡: "지난번 취소가 잦으셔서 이번엔 보증금 ₩20,000을 예치해주세요"
- 보증금은 출석 시 자동 환급 (수강권 차감 외 별도)

## 9. M-02 분쟁 방패 — 핵심 동작 사양

### 9.1 등록 시점 자동 증거화
- 회원 등록 즉시 카카오 알림톡 발송:
  - 가격 (정상가 / 할인가)
  - 환불 정책 본문 (사전 승인된 템플릿)
  - 계약서 PDF 다운로드 링크 (Supabase Storage 서명 URL, 영구)
- 발송 로그 영구 보존 (`audit_logs`, 7년)

### 9.2 환불 자동 계산기
```typescript
// 계약서에 명시된 표준 환불 공식
환불액 = 결제금액 - (정상가 × 사용회차) - (결제금액 × 0.10)
       └─ 위약금 10%
```
- 회원이 환불 신청 시 본인 모바일에서 시뮬레이션 화면 먼저
- 동의 체크 후 신청 → 원장 승인 → 환불 처리
- 모든 단계 카톡 발송 + 로그

### 9.3 증거 패키지 1초 출력
- 분쟁 발생 시 원장이 버튼 한 번 클릭:
  1. 등록 시점 카톡 발송 캡쳐
  2. 계약서 PDF (서명 포함)
  3. 출석 이력
  4. 환불 시뮬레이션 동의 기록
  5. 응대 대화 전체 로그
- 한 개의 PDF로 묶어서 다운로드 (필요시 변호사에게 그대로 전달 가능)

### 9.4 응대 스크립트 라이브러리
- "그래도 너무한 거 아니에요" 류 30가지 시나리오
- 각 시나리오마다 3개 톤 (강함·중립·부드러움)
- M-01의 AI 초안 생성 시 컨텍스트로 주입

## 10. Phase 1 MVP 범위 (16주, 4주 × 4 스프린트)

### 만들 것
- [ ] 워크스페이스 생성·로그인 (카카오)
- [ ] 회원 CRUD + 수강권 관리
- [ ] 예약 + 출석 처리 (노쇼 카운트)
- [ ] M-01 인박스 (카톡 알림톡·친구톡 우선, 인스타·SMS는 Phase 2)
- [ ] M-01 AI 자동 응대 초안 (검토 모드만, 자동 발송 X)
- [ ] M-02 등록 시점 자동 증거화 + 환불 자동 계산기
- [ ] M-02 증거 패키지 출력
- [ ] 결제 (토스페이먼츠)
- [ ] 단일 지점 운영

### 절대 안 만들 것 (Phase 2~3)
- 강사 평가/이탈 분석
- 다지점
- 실시간 손익 대시보드
- 의사결정 시뮬레이터
- 회원 운동 정체 알림
- 인스타 DM 통합 (Phase 2)
- 자동 발송 모드 (Phase 2)

## 11. 디렉토리 구조

```
spring/
  app/
    (auth)/login/page.tsx
    (workspace)/[studioSlug]/
      dashboard/
      members/
      reservations/
      inbox/                  ← M-01
      disputes/               ← M-02
      packages/
      settings/
    api/
      webhook/
        kakao/                ← 카톡 인바운드
        toss/                 ← 결제 webhook
      trpc/[trpc]/route.ts
      cron/                   ← QStash 호출
  lib/
    db/
      schema.ts               ← Drizzle 스키마
      migrations/
    auth/
    kakao/                    ← 알림톡 SDK 래퍼
    toss/                     ← 토스페이먼츠 래퍼
    ai/
      prompts/                ← 시스템 프롬프트
      classify.ts             ← 의도 분류
      draft.ts                ← 응대 초안 생성
    pdf/                      ← 영수증·계약서·증거 패키지
  components/
    ui/                       ← shadcn
    inbox/
    disputes/
    members/
  docs/
    PRD.md
    DATA_MODEL.md
    DESIGN_SYSTEM.md
    KAKAO_TEMPLATES.md
    DECISIONS/                ← ADR 기록
  tests/
```

## 12. 한국 시장 특수 요구사항

- **개인정보보호법 (PIPA)**: 회원 가입 시 명시적 동의 항목 4개 (수집·이용·제3자 제공·마케팅)
- **카카오 알림톡 템플릿**: 사전 승인 필요, 변수는 `#{변수명}` 형식
- **부가세 적립**: 매출의 10% 자동 별도 계정 표시
- **본인인증**: 강사 입사 시 필수 (NICE V2), 회원은 선택
- **개인사업자 vs 법인**: 사업자번호 형식 다름 — 검증 시 둘 다 처리
- **시간대**: `Asia/Seoul` 하드코딩. UTC 변환은 표시 직전에만.

## 13. 코딩 컨벤션

### 13.1 네이밍
- 도메인 한글 용어는 유지: `member`, `coach`, `reservation`, `noshow`, `refund`, `dispute`
- 변수는 영문 camelCase, 타입은 PascalCase
- DB 컬럼은 snake_case (Drizzle 자동 매핑)

### 13.2 에러 처리
- 사용자 facing: 한국어, 친절, 다음 행동 제시
- 서버 로그: 영어, 구조화 (Sentry 태그 활용)
- `throw` 대신 `Result<T, E>` 패턴 권장 (특히 결제·환불)

### 13.3 커밋 메시지
- Conventional Commits, **본문은 한국어**
- 예: `feat(inbox): 카카오 알림톡 인바운드 webhook 추가`

### 13.4 PR 단위
- 1 PR = 1 의도. 200줄 넘으면 쪼개.
- 모든 PR에 "왜" 1줄 + "어떻게" 3줄 이내 설명

### 13.5 테스트 우선순위
1. 환불 자동 계산기 (Vitest 단위 테스트 필수)
2. 노쇼 차감 로직 (단위)
3. 결제 전체 플로우 (Playwright E2E)
4. 인박스 UI는 수동 테스트 OK

## 14. 너가 절대 하지 말 것

- 추측해서 새 라이브러리 도입하지 마. 위 스택만 사용.
- 회원 개인정보를 로그에 찍지 마. 마스킹 헬퍼 사용.
- 결제·환불 관련 코드를 테스트 없이 머지 시도 X
- "임시로" 어떤 데이터를 클라이언트에서만 처리하는 짓 X
- Phase 2/3 기능을 미리 만드는 야망 X — MVP 끝나면 다시 보자
- shadcn 컴포넌트를 fork해서 수정하지 마. props로 해결되면 props.
- Server Component에서 Client Hook 호출 X (당연하지만 자주 실수함)

## 15. 너가 항상 할 것

- 새 기능 시작 전 `/docs/DECISIONS/`에 ADR(아키텍처 결정 기록) 1장 작성
- 데이터 모델 변경 시 마이그레이션 + rollback 둘 다
- 카톡 발송이 들어가는 모든 경로는 `audit_logs`에도 기록
- 시간은 UTC로 저장, 표시할 때 KST 변환
- 통화는 정수(원) 저장. `Decimal` 사용 금지(JS 부동소수점 함정).
- 모르겠으면 물어봐. 추측보다 질문이 싸다.

## 16. 스프린트 로드맵 (Phase 1, 16주)

| Sprint | 기간 | Deliverable |
|---|---|---|
| 1 | Week 1–4 | 토대 — Next 15 + Supabase + Drizzle 스키마 v1 + 카카오 로그인 + 워크스페이스 + 멀티테넌시 가드 + tRPC + Sentry/PostHog/CI |
| 2 | Week 5–8 | 운영 한 사이클 — 회원 / 수강권 / 토스페이먼츠 결제 / 예약 / 출석 / 노쇼 카운트 / 환불 계산기 (순수 함수) |
| 3 | Week 9–12 | M-01 인박스 — 카톡 알림톡 webhook + 인박스 UI + 의도 분류기 + AI 응대 초안 (검토 모드) + 톤 학습 fewshot |
| 4 | Week 13–16 | M-02 분쟁 방패 — 등록 시점 자동 증거화 + 계약서 PDF + 환불 시뮬레이션 + 증거 패키지 출력 + 결제·환불 E2E |

각 스프린트 끝에 작동하는 데모 1개씩.

## 17. 참고 자료

- 카카오 알림톡: https://developers.kakao.com/docs/latest/ko/message/rest-api
- 토스페이먼츠: https://docs.tosspayments.com
- Supabase: https://supabase.com/docs
- Drizzle: https://orm.drizzle.team/docs/overview
- Anthropic API: https://docs.claude.com
- 개인정보보호법 가이드라인: https://www.privacy.go.kr

---

**마지막 한 줄**: 원장이 새벽 5시 47분에 깨어 있어야 한다면, 그 시간만큼은 SPRING이 깨어 있게 한다. 모든 코드는 이 한 줄을 향한다.
