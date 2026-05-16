# ADR 0001 — 기술 스택 선정

| | |
|---|---|
| Status | Accepted |
| Date | 2026-05-16 |
| Decider | 1인 빌더 (원장) |
| Supersedes | — |
| Superseded by | — |

## Context

SPRING은 한국 필라테스 스튜디오 원장을 위한 수직형 SaaS다. Phase 1 MVP를 16주 안에 1인 빌더 환경에서 출시해야 한다. 다음 제약 아래에서 스택을 결정한다:

- **개발자 1명** — 풀스택 + PM + QA + 디자인 겸임
- **한국 시장** — 카카오 알림톡, 토스페이먼츠, NICE 본인인증, PIPA 동의 4종 등 현지 통합 다수
- **민감 도메인** — 결제·환불·개인정보. 감사 로그 7년 보존
- **AI 기능 핵심** — M-01 응대 초안 생성이 제품의 차별화 축
- **단일 지점 우선** — 다지점은 Phase 3. 멀티 테넌시는 워크스페이스 = 스튜디오 1:1
- **예산** — 초기 월 운영비 ≤ 10만원 (호스팅 + DB + 옵저버빌리티), 회원 100스튜디오까지 ≤ 50만원

## Considered

### 옵션 A — Next.js 16 + Supabase + Drizzle + tRPC (선정)
- 프론트·API 단일 코드베이스, RSC로 데이터 가까이서 페치
- Supabase가 Auth + DB + Storage + Realtime을 한 묶음으로 제공 → 1인 운영 부담 ↓
- Drizzle = 타입 안전 + raw SQL 가까운 ORM, Drizzle Kit 마이그레이션 단순
- tRPC = 클라이언트↔서버 타입 동기화. 별도 OpenAPI 스펙 불필요

### 옵션 B — T3 Stack (Next + Prisma + tRPC + NextAuth)
- 검증된 조합, 학습 자료 풍부
- Prisma 마이그레이션이 Supabase RLS와 마찰 (스키마 충돌 시 디버깅 비용)
- NextAuth는 Auth.js로 분기, 카카오 OAuth는 가능하나 매직링크/소셜 동시 지원 시 설정 복잡
- 별도 DB 호스팅 필요 (Neon/Railway) → Supabase 단일 운영 대비 분산

### 옵션 C — Remix + PlanetScale + Drizzle
- Remix의 form-first 모델은 좋지만, RSC 시대 이후 차별 좁아짐
- PlanetScale의 vitess는 RLS 미지원 → 멀티 테넌시 직접 구현 부담
- 한국 사용자 데이터 거주 요건 시 PlanetScale 리전 선택지 좁음

### 옵션 D — RedwoodJS / Rails + React
- RedwoodJS: 풀스택 컨벤션 강력하지만 커뮤니티 성장 느림 (2026년 시점 위험)
- Rails: 안정적이지만 RSC/Edge 시대의 프론트 성능 이점 포기. 1인 빌더가 두 언어/런타임 운영 부담

## Decision

**옵션 A 채택.**

| 영역 | 선정 | 버전 (2026-05) |
|---|---|---|
| 프론트엔드 | Next.js (App Router, RSC) | 16.2 |
| 언어 | TypeScript strict | 5.x |
| 스타일 | Tailwind CSS + shadcn/ui | v4 |
| 폰트 | Pretendard (npm) + Noto Serif KR + JetBrains Mono | — |
| 클라이언트 상태 | Zustand (최소화) + TanStack Query | latest |
| 폼 | react-hook-form + zod | latest |
| 백엔드 | Next Route Handlers + tRPC v11 | latest |
| ORM | Drizzle ORM + Drizzle Kit | latest |
| DB | PostgreSQL 15+ (Supabase) | — |
| 인증 | Supabase Auth (카카오 OAuth + 매직링크) | — |
| 스토리지 | Supabase Storage (계약서, 증거 PDF) | — |
| 실시간 | Supabase Realtime (인박스) | — |
| 결제 | 토스페이먼츠 (`@tosspayments/payment-sdk`) | latest |
| 카카오 알림톡 | Solapi (CoolSMS) — Sprint 3에서 NHN Toast 비교 후 최종 결정 | — |
| AI | Anthropic Claude API (`claude-sonnet-4-7`) | — |
| 작업 큐 | Upstash QStash | — |
| 옵저버빌리티 | Sentry + PostHog | — |
| 호스팅 | Vercel + Supabase | — |
| 개발 도구 | pnpm + Biome + Vitest + Playwright | — |

## Consequences

### Positive
- **운영 단순화**: Supabase로 Auth/DB/Storage/Realtime 단일 벤더 → 청구·디버깅 한 곳
- **타입 안정성**: tRPC + Drizzle + zod 삼각구조로 클라이언트~DB 풀체인 타입 보장
- **빠른 프로토타이핑**: shadcn/ui로 컴포넌트 디자인 비용 최소화, 톤은 Tailwind 토큰으로 일관 적용
- **Edge 친화**: Vercel + Next 16 + Supabase가 모두 Edge 런타임 지원 → 한국 사용자 지연 시간 ↓
- **AI 비용 통제 가능**: Claude API의 프롬프트 캐싱으로 가격/시간표 FAQ 99% 캐시 적중 목표 가능

### Negative
- **Vendor lock-in**: Supabase에 4가지(Auth/DB/Storage/Realtime) 의존. 이전 비용 큼
  - 완화: 각 영역별 추상화 레이어 (`lib/auth/`, `lib/db/`, `lib/storage/`)로 인터페이스 격리
- **Next 16 신규성**: 2026년 1월 시점 안정 출시 직후. 일부 라이브러리 호환성 이슈 가능
  - 완화: 외부 라이브러리는 검증된 것만 (CLAUDE.md §14 "추측해서 새 라이브러리 도입 금지")
- **Tailwind v4 학습 비용**: `@theme` 블록 + `@import "tailwindcss"` 패러다임이 v3와 다름
  - 완화: PR #1에서 이미 적용·검증 완료
- **카카오 알림톡 템플릿 사전 승인 의존**: SPRING 출시 일정이 카카오 승인 일정에 묶임
  - 완화: Sprint 1 시작 즉시 템플릿 5종 신청 (M-02 등록 증거 / 환불 / 노쇼 / 새벽 응답 / 결제 완료)

### Neutral
- **Biome 채택 (ESLint/Prettier 대체)**: 빠르지만 생태계는 ESLint 대비 좁음. 1인 환경엔 속도 이점 더 큼.
- **Drizzle 채택 (Prisma 대신)**: SQL 가까운 표현, RLS와 마찰 적음. 단, Prisma의 GUI(Studio) 대신 직접 SQL 또는 Supabase Dashboard 사용.
- **모노레포 X (단일 패키지)**: Phase 2에서 admin/marketing 분리 필요 시 turborepo 도입 — 그 전엔 단순화.

## Follow-ups

- ADR 0002 — Solapi vs NHN Toast Bizmessage 카카오 알림톡 SDK 선정 (Sprint 3 시작 전)
- ADR 0003 — 환불 정책 표준 공식의 법적 검토 결과 반영 (Sprint 4 시작 전)
- ADR 0004 — 새벽 모드 구현 방식 (QStash cron vs Supabase scheduled function) — Phase 2 진입 시
