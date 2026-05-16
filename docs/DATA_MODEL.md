# SPRING — Data Model

> Drizzle ORM + PostgreSQL (Supabase) 기준. 실제 `lib/db/schema.ts`는 Sprint 1 PR에서 별도 작성. 본 문서는 그 스키마가 따라야 할 사양이다.

| | |
|---|---|
| 버전 | v0.1 (초안) |
| 작성일 | 2026-05-16 |
| DB | PostgreSQL 15+ (Supabase) |
| ORM | Drizzle ORM |
| 마이그레이션 | Drizzle Kit |

## 0. 원칙

1. 모든 user-facing 테이블은 `studio_id` 컬럼 + Supabase RLS 정책 필수
2. PK는 `uuid v7` (`gen_random_uuid()` + 시간 정렬 가능). 정수 시퀀스 금지
3. 시각은 `timestamptz` UTC 저장. 표시 직전 KST 변환
4. 통화는 `integer` (단위: 원). `numeric`/`decimal` 금지
5. 모든 테이블에 `created_at`, `updated_at` 필수. soft-delete 필요한 곳만 `deleted_at`
6. 외래키는 `on delete restrict` 기본. cascade는 명시적 검토 후
7. 컬럼명 snake_case, Drizzle이 camelCase로 자동 매핑

## 1. ERD

```mermaid
erDiagram
    studios ||--o{ users : has
    studios ||--o{ members : has
    studios ||--o{ packages : defines
    studios ||--o{ reservations : owns
    studios ||--o{ inbox_threads : owns
    studios ||--o{ disputes : owns
    studios ||--o{ audit_logs : records

    users ||--o| coaches : "is (optional)"
    users ||--o{ reservations : "coaches"
    users ||--o{ ai_drafts : "reviewed_by"

    members ||--o{ member_packages : "owns"
    members ||--o{ reservations : "books"
    members ||--o{ inbox_threads : "speaks in"
    members ||--o{ contracts : "signs"
    members ||--o{ disputes : "subject of"

    packages ||--o{ member_packages : "instance of"

    member_packages ||--o{ reservations : "consumed by"

    reservations ||--o| attendances : "fulfilled by"

    inbox_threads ||--o{ inbox_messages : "contains"
    inbox_threads ||--o{ ai_drafts : "drafts for"

    disputes ||--o{ contracts : "references"
```

## 2. 테이블 스펙

### 2.1 `studios` — 스튜디오 (워크스페이스)
| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| slug | text | UNIQUE, NOT NULL | URL 식별자 (예: `spring-studio`) |
| name | text | NOT NULL | 표시 이름 |
| owner_user_id | uuid | FK → users.id | 원장 |
| business_number | text | UNIQUE | 사업자등록번호 (10자리, 검증됨) |
| timezone | text | NOT NULL DEFAULT 'Asia/Seoul' | 다국가 확장 대비 |
| refund_policy_version | int | NOT NULL DEFAULT 1 | 환불 정책 버전 (이력 추적) |
| created_at | timestamptz | NOT NULL DEFAULT now() | |
| updated_at | timestamptz | NOT NULL DEFAULT now() | |

인덱스: `slug` (UNIQUE)

### 2.2 `users` — 시스템 사용자 (원장·강사·직원)
Supabase Auth와 1:1 매핑. `auth.users.id` = `users.id`.

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK (= auth.users.id) | |
| studio_id | uuid | FK → studios.id, NOT NULL | |
| email | text | NOT NULL | |
| name | text | NOT NULL | |
| phone | text | | 마스킹 표시 |
| role | text | NOT NULL CHECK (role IN ('owner','coach','staff')) | |
| kakao_user_id | text | | OAuth 매핑 |
| created_at | timestamptz | NOT NULL | |
| updated_at | timestamptz | NOT NULL | |

인덱스: `(studio_id, role)`

### 2.3 `members` — 회원
| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| studio_id | uuid | FK, NOT NULL | |
| name | text | NOT NULL | |
| phone | text | NOT NULL | E.164 정규화 |
| birth_date | date | | |
| gender | text | CHECK (IN ('f','m','x')) | |
| pipa_consents | jsonb | NOT NULL | `{collection: ts, use: ts, third_party: ts, marketing: ts \| null}` |
| noshow_count_90d | int | NOT NULL DEFAULT 0 | 트리거로 갱신 |
| noshow_risk | text | NOT NULL DEFAULT 'low' CHECK (IN ('low','high')) | |
| memo | text | | |
| kakao_channel_user_id | text | | 카톡 친구톡 식별자 |
| created_at | timestamptz | NOT NULL | |
| updated_at | timestamptz | NOT NULL | |
| deleted_at | timestamptz | | soft-delete (회원 정보 보존 의무) |

인덱스: `(studio_id, phone)` UNIQUE, `(studio_id, name)` (검색용 GIN)

### 2.4 `coaches` — 강사 메타 (users 1:1 확장)
| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| user_id | uuid | PK, FK → users.id | |
| studio_id | uuid | FK, NOT NULL | |
| nice_verified_at | timestamptz | | NICE 본인인증 완료 시각 (Phase 1엔 NULL 허용) |
| commission_rate | int | NOT NULL DEFAULT 50 | 강사 정산율 % |
| started_at | date | NOT NULL | 입사일 |
| ended_at | date | | 퇴사일 (soft) |
| created_at | timestamptz | NOT NULL | |
| updated_at | timestamptz | NOT NULL | |

### 2.5 `packages` — 수강권 정의
| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| studio_id | uuid | FK, NOT NULL | |
| name | text | NOT NULL | 예: "그룹 10회권" |
| sessions | int | NOT NULL CHECK (>0) | 총 회차 |
| price_won | int | NOT NULL CHECK (>=0) | 정상가 (원) |
| valid_days | int | NOT NULL DEFAULT 90 | 유효일 |
| package_type | text | NOT NULL CHECK (IN ('group','duet','private')) | |
| active | boolean | NOT NULL DEFAULT true | 판매 중 여부 |
| created_at | timestamptz | NOT NULL | |
| updated_at | timestamptz | NOT NULL | |

인덱스: `(studio_id, active)`

### 2.6 `member_packages` — 회원 보유 수강권
| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| studio_id | uuid | FK, NOT NULL | |
| member_id | uuid | FK → members.id, NOT NULL | |
| package_id | uuid | FK → packages.id, NOT NULL | |
| sessions_total | int | NOT NULL | 구매 시점 스냅샷 |
| sessions_used | int | NOT NULL DEFAULT 0 | |
| price_paid_won | int | NOT NULL | 결제 시점 스냅샷 (할인 반영) |
| price_normal_won | int | NOT NULL | 정상가 스냅샷 (환불 계산용) |
| valid_until | date | NOT NULL | |
| payment_id | uuid | FK → payments.id | |
| status | text | NOT NULL DEFAULT 'active' CHECK (IN ('active','expired','refunded')) | |
| created_at | timestamptz | NOT NULL | |
| updated_at | timestamptz | NOT NULL | |

인덱스: `(studio_id, member_id, status)`

### 2.7 `reservations` — 예약
| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| studio_id | uuid | FK, NOT NULL | |
| member_id | uuid | FK, NOT NULL | |
| coach_user_id | uuid | FK → users.id, NOT NULL | |
| member_package_id | uuid | FK | NULL 허용 (드롭인 결제용) |
| starts_at | timestamptz | NOT NULL | UTC |
| ends_at | timestamptz | NOT NULL | UTC |
| status | text | NOT NULL DEFAULT 'booked' CHECK (IN ('booked','cancelled','completed','no_show')) | |
| cancelled_at | timestamptz | | |
| cancellation_reason | text | | |
| created_at | timestamptz | NOT NULL | |
| updated_at | timestamptz | NOT NULL | |

인덱스: `(studio_id, starts_at)`, `(member_id, starts_at desc)`

### 2.8 `attendances` — 출석 (예약과 분리)
> 분리 이유: 노쇼 차감 정책이 자주 바뀌고, 분쟁 시 "예약은 있었으나 출석 처리 안 됨"을 명확히 보여줘야 함.

| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| studio_id | uuid | FK, NOT NULL | |
| reservation_id | uuid | FK, NOT NULL UNIQUE | |
| member_id | uuid | FK, NOT NULL | |
| attended | boolean | NOT NULL | true=출석, false=노쇼 |
| checked_in_at | timestamptz | | |
| checked_in_by | uuid | FK → users.id | |
| session_consumed | boolean | NOT NULL | 회차 차감 여부 (정책에 따라 변동) |
| memo | text | | |
| created_at | timestamptz | NOT NULL | |

### 2.9 `payments` — 결제 (토스페이먼츠 매핑)
| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| studio_id | uuid | FK, NOT NULL | |
| member_id | uuid | FK, NOT NULL | |
| amount_won | int | NOT NULL | |
| toss_payment_key | text | UNIQUE | 토스 webhook 매칭용 |
| toss_order_id | text | UNIQUE NOT NULL | |
| status | text | NOT NULL CHECK (IN ('pending','paid','partially_refunded','refunded','failed')) | |
| paid_at | timestamptz | | |
| refunded_amount_won | int | NOT NULL DEFAULT 0 | |
| created_at | timestamptz | NOT NULL | |
| updated_at | timestamptz | NOT NULL | |

### 2.10 `inbox_threads` — 통합 인박스 스레드
| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| studio_id | uuid | FK, NOT NULL | |
| member_id | uuid | FK | NULL 허용 (미식별 첫 문의) |
| channel | text | NOT NULL CHECK (IN ('kakao_alimtalk','kakao_chingoo','sms','instagram_dm','naver_talktalk')) | |
| external_thread_id | text | NOT NULL | 채널측 식별자 |
| status | text | NOT NULL DEFAULT 'open' CHECK (IN ('open','closed','snoozed')) | |
| last_message_at | timestamptz | NOT NULL | 정렬용 |
| unread_count | int | NOT NULL DEFAULT 0 | 원장 기준 |
| created_at | timestamptz | NOT NULL | |
| updated_at | timestamptz | NOT NULL | |

인덱스: `(studio_id, status, last_message_at desc)`

### 2.11 `inbox_messages` — 메시지
| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| studio_id | uuid | FK, NOT NULL | |
| thread_id | uuid | FK → inbox_threads.id, NOT NULL | |
| direction | text | NOT NULL CHECK (IN ('inbound','outbound')) | |
| body | text | NOT NULL | |
| sent_at | timestamptz | NOT NULL | |
| sent_by_user_id | uuid | FK → users.id | outbound일 때만 |
| ai_draft_id | uuid | FK → ai_drafts.id | AI 초안에서 발송된 경우 |
| external_message_id | text | | 채널측 식별자 |
| intent | text | | 분류기 결과 (가격/시간표/체험/노쇼/환불/기타) |
| created_at | timestamptz | NOT NULL | |

인덱스: `(thread_id, sent_at)`

### 2.12 `ai_drafts` — AI 응대 초안
| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| studio_id | uuid | FK, NOT NULL | |
| thread_id | uuid | FK, NOT NULL | |
| trigger_message_id | uuid | FK → inbox_messages.id, NOT NULL | |
| body | text | NOT NULL | |
| status | text | NOT NULL DEFAULT 'pending' CHECK (IN ('pending','sent','dismissed','edited_sent')) | |
| reviewed_by_user_id | uuid | FK → users.id | |
| reviewed_at | timestamptz | | |
| model | text | NOT NULL DEFAULT 'claude-sonnet-4-7' | |
| token_input | int | NOT NULL | 비용 추적 |
| token_output | int | NOT NULL | |
| created_at | timestamptz | NOT NULL | |

인덱스: `(studio_id, status, created_at desc)`

### 2.13 `disputes` — 분쟁 기록
| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| studio_id | uuid | FK, NOT NULL | |
| member_id | uuid | FK, NOT NULL | |
| opened_at | timestamptz | NOT NULL | |
| opened_by_user_id | uuid | FK → users.id | |
| category | text | NOT NULL CHECK (IN ('refund','noshow_charge','contract','other')) | |
| status | text | NOT NULL DEFAULT 'open' CHECK (IN ('open','resolved','escalated')) | |
| resolution | text | | 해결 메모 |
| evidence_pdf_path | text | | Supabase Storage 경로 |
| created_at | timestamptz | NOT NULL | |
| updated_at | timestamptz | NOT NULL | |

### 2.14 `contracts` — 전자 계약서
| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| studio_id | uuid | FK, NOT NULL | |
| member_id | uuid | FK | 회원 계약 |
| coach_user_id | uuid | FK → users.id | 강사 입사 계약 (Phase 3) |
| kind | text | NOT NULL CHECK (IN ('member_enrollment','refund','coach_employment')) | |
| pdf_path | text | NOT NULL | Supabase Storage 영구 경로 |
| signed_at | timestamptz | | |
| signature_method | text | NOT NULL CHECK (IN ('checkbox','kakao_alimtalk','offline')) | |
| refund_policy_version | int | NOT NULL | studios.refund_policy_version 스냅샷 |
| created_at | timestamptz | NOT NULL | |

### 2.15 `audit_logs` — 감사 로그 (7년 보존)
| 컬럼 | 타입 | 제약 | 설명 |
|---|---|---|---|
| id | uuid | PK | |
| studio_id | uuid | FK, NOT NULL | |
| actor_user_id | uuid | FK → users.id | NULL 허용 (시스템 동작) |
| action | text | NOT NULL | 예: `payment.refund`, `kakao.send`, `package.session_consume` |
| target_type | text | NOT NULL | 예: `member`, `payment`, `inbox_message` |
| target_id | uuid | NOT NULL | |
| metadata | jsonb | NOT NULL DEFAULT '{}' | 액션별 추가 정보 |
| ip | inet | | |
| user_agent | text | | |
| created_at | timestamptz | NOT NULL DEFAULT now() | |

인덱스: `(studio_id, created_at desc)`, `(target_type, target_id)`

**보존 정책**: 7년. Phase 1엔 단순 INSERT. Phase 2에서 파티션(월 단위) + 콜드 스토리지 이전.

## 3. RLS 정책 패턴

모든 user-facing 테이블에 동일 패턴:

```sql
-- 예: members 테이블
ALTER TABLE members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "members_studio_isolation" ON members
  FOR ALL
  USING (studio_id IN (
    SELECT studio_id FROM users WHERE id = auth.uid()
  ));
```

`audit_logs`는 INSERT만 허용, SELECT는 owner role만:
```sql
CREATE POLICY "audit_logs_owner_read" ON audit_logs
  FOR SELECT
  USING (studio_id IN (
    SELECT studio_id FROM users WHERE id = auth.uid() AND role = 'owner'
  ));
```

## 4. 마이그레이션 전략

- Drizzle Kit `drizzle-kit generate` → SQL 파일 → `lib/db/migrations/` 커밋
- 모든 마이그레이션은 forward-only. rollback은 별도 마이그레이션으로
- Sprint 1 PR 단위:
  - PR #4-1: studios, users, audit_logs, RLS 헬퍼 함수
  - PR #4-2: members, packages, member_packages, payments
  - PR #4-3: reservations, attendances
  - PR #4-4: inbox_threads, inbox_messages, ai_drafts (Sprint 3 직전)
  - PR #4-5: disputes, contracts (Sprint 4 직전)

## 5. 시드 데이터

`lib/db/seed.ts` (Sprint 1 후반):
- 데모 스튜디오 1개
- 데모 강사 1명
- 데모 회원 5명 (다양한 noshow_risk)
- 데모 수강권 3종 (그룹 10·20회권, 듀엣 5회권)
- 데모 예약 14건 (지난주 + 다음주)

시드는 dev/test 환경 전용. prod에는 절대 실행 안 됨 (`NODE_ENV` 가드).

## 6. 변경 이력
| 일자 | 버전 | 변경 |
|---|---|---|
| 2026-05-16 | v0.1 | 초안 작성 |
