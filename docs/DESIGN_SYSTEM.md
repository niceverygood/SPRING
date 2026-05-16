# SPRING — Design System

> 종이 위의 잉크 같은 톤. 화려함 없이, 정확하고 결정 가능하게. 본 문서는 Tailwind v4 토큰과 1:1로 매핑된다 (`app/globals.css`의 `@theme` 블록).

| | |
|---|---|
| 버전 | v0.1 (초안) |
| 작성일 | 2026-05-16 |
| 토큰 위치 | `app/globals.css` `@theme` |
| 컴포넌트 위치 | `components/ui/` (shadcn 기반) |

---

## 1. 디자인 원칙 3개

1. **무미건조하게.** 원장 대시보드는 호들갑 떨지 않는다. 숫자와 사실. 애니메이션·그림자·로딩 스피너 최소화.
2. **종이의 질감.** 배경은 흰색이 아닌 `paper` 톤. 카드·표는 살짝 더 밝은 `card`. 화면이 모니터처럼 보이지 않도록.
3. **클릭 한 번이면 끝.** 환불 신청·증거 패키지·메시지 발송 모두 1-클릭. 확인 모달은 결제·환불에만.

## 2. 컬러

### 2.1 팔레트 (브랜드 9색)

| 토큰 | HEX | Tailwind 클래스 | 용도 |
|---|---|---|---|
| `--color-paper` | `#F4EDDD` | `bg-paper` | 페이지 배경 |
| `--color-card` | `#F9F4E8` | `bg-card` | 카드·표 배경 |
| `--color-ink` | `#1B1612` | `text-ink`, `bg-ink` | 본문, 표 헤더 |
| `--color-ink-soft` | `#4A3E33` | `text-ink-soft` | 보조 본문 |
| `--color-ink-mute` | `#806E5A` | `text-ink-mute` | 캡션, placeholder |
| `--color-clay` | `#8B3A2E` | `bg-clay`, `text-clay` | 메인 CTA, 강조, 브랜드 마크 |
| `--color-clay-soft` | `#B85C45` | `bg-clay-soft` | clay hover, secondary 액센트 |
| `--color-moss` | `#2D4A3E` | `bg-moss`, `text-moss` | 인사이트 박스, 성공 상태 |
| `--color-rule` | `#C9B89C` | `border-rule` | 1px 구분선, 카드 보더 |

### 2.2 의미 컬러 (semantic)
Phase 1엔 별도 토큰 없이 위 9색으로 표현:
- 성공: `text-moss` + 텍스트 "처리됨"
- 경고: `text-clay` + 텍스트 "확인 필요"
- 위험: `text-clay-soft` (배경 X) + 텍스트 "되돌릴 수 없음"

레드/그린/엘로 같은 Material 톤은 의도적으로 배제. 이미 종이 위의 잉크 컨셉.

### 2.3 색약 대비
- `clay`(빨강 계열)와 `moss`(녹색 계열)를 같은 화면에서 의미 구분에 동시 사용할 때, 반드시 텍스트 라벨 병기
- 단순 색만으로 의미 전달 금지

### 2.4 다크 모드
**Phase 1: 안 함.** 페이퍼 톤이 정체성. 다크모드 도입 시 정체성 희석. Phase 3 이후 재검토.

## 3. 타이포그래피

### 3.1 폰트 패밀리

| 토큰 | Tailwind | 패밀리 | 용도 |
|---|---|---|---|
| `--font-sans` | `font-sans` | Pretendard Variable | 본문 (기본) |
| `--font-display` | `font-display` | Noto Serif KR | 페이지 제목, 브랜드 마크 |
| `--font-mono` | `font-mono` | JetBrains Mono | 코드, 영수증 번호, 시간, 금액 |

### 3.2 스케일 (Tailwind 기본 + 적용 가이드)

| 클래스 | 크기 | 용도 |
|---|---|---|
| `text-6xl font-display font-bold` | 60px | 브랜드 마크 (랜딩 등) |
| `text-3xl font-display font-semibold` | 30px | 페이지 제목 |
| `text-xl font-display font-semibold` | 20px | 섹션 제목 |
| `text-base` | 16px | 본문 기본 |
| `text-sm` | 14px | 보조 본문, 표 셀 |
| `text-xs font-mono uppercase tracking-widest` | 12px | 라벨, 메타 정보 |
| `text-[11px] font-mono` | 11px | footer, 시각 표시 |

### 3.3 줄 간격 (line-height)
- 본문: `leading-relaxed` (1.625)
- 표 셀: `leading-snug` (1.375)
- 제목: `leading-tight` (1.25) 또는 `leading-none` (브랜드 마크)

### 3.4 한글 가독성
- Pretendard는 한글에 최적화 — 별도 letter-spacing 조정 불필요
- 영문 혼용 시 `tracking-tight` 금지 (한글이 좁아 보임)

## 4. 간격 (Spacing)

Tailwind 기본 4px 그리드 사용. SPRING 추가 규칙:
- 카드 내부 패딩: `p-6` (24px)
- 카드 간 간격: `gap-6` (24px)
- 섹션 간 간격: `gap-10` ~ `gap-12` (40~48px)
- 페이지 좌우 패딩: 모바일 `px-4`, 데스크탑 `px-6` (전체 폭은 `max-w-3xl` ~ `max-w-6xl`)

## 5. 컴포넌트 카탈로그

### 5.1 Button (`components/ui/button.tsx`)
| Variant | 모양 | 용도 |
|---|---|---|
| `default` | clay 배경 / 흰 텍스트 | 메인 CTA (1 화면당 1개 권장) |
| `outline` | ink 보더 / 투명 배경 | 보조 액션 |
| `ghost` | 보더 없음 / hover만 card 배경 | 표 안 인라인 액션 |

| Size | 높이 | 용도 |
|---|---|---|
| `sm` | 36px | 표 행 안, 인라인 |
| `default` | 40px | 폼·카드 안 기본 |
| `lg` | 44px | 결제·환불 같은 단호한 액션 |

규칙:
- 한 화면에 메인 CTA는 1개. 2개 이상 필요하면 디자인이 잘못된 것
- "삭제·환불" 같은 위험 액션은 default 색 그대로 + 모달 확인 (별도 빨강 variant 없음)

### 5.2 Card (Sprint 1 후반)
- 배경 `bg-card`, 보더 `border border-rule rounded-lg`, 그림자 X
- 패딩 `p-6`
- 헤더가 있으면 `border-b border-rule pb-4 mb-4`

### 5.3 Input (Sprint 2)
- 배경 `bg-paper`, 보더 `border border-rule`, focus `border-ink ring-1 ring-ink`
- 높이 `h-10`, 패딩 `px-3`
- placeholder: `text-ink-mute`

### 5.4 Form (Sprint 2)
- react-hook-form + zod
- 라벨 위, 인풋 아래, 에러 메시지는 인풋 바로 아래 `text-clay text-sm mt-1`
- 필수 표시: 라벨 옆 `*` (clay 색)

### 5.5 Modal (Sprint 1 후반)
- 백드롭 `rgba(27,22,18,0.6)` (ink 60%)
- 컨테이너 가운데, `bg-paper`, `border border-rule rounded-lg`, `max-w-md`
- 닫기는 ESC + 우상단 X + 백드롭 클릭 모두 허용
- 결제·환불 모달은 백드롭 클릭 닫기 비활성화

### 5.6 Toast (Sprint 2)
- 우측 상단 고정, `bg-ink text-paper`, 자동 3초 후 사라짐
- 종류 3개:
  - 일반: 회색 (`bg-ink`)
  - 성공: 왼쪽 4px `border-l-moss`
  - 경고: 왼쪽 4px `border-l-clay`

### 5.7 Table (Sprint 2)
- 헤더 `bg-ink text-paper text-xs uppercase tracking-wide font-mono`
- 행 배경은 alternating 없음. 보더 `border-b border-rule`
- 셀 패딩 `px-4 py-3`, 행간 16px (텍스트는 `text-sm`)
- hover 시 `bg-card`
- 모바일 (≤ 640px): 표 대신 카드 리스트로 자동 변환 (Phase 1엔 회원 목록만 적용)

### 5.8 Badge (Sprint 2)
- 작은 둥근 라벨, `text-xs font-mono uppercase tracking-wide px-2 py-0.5 rounded`
- 색 조합:
  - `bg-card text-ink-soft border border-rule` — 중립
  - `bg-clay/10 text-clay border border-clay/20` — 강조
  - `bg-moss/10 text-moss border border-moss/20` — 성공

## 6. 톤 & 보이스

### 6.1 원장 대시보드 UI 카피
- 무미건조, 짧게, 결정 가능하게
- ❌ "🎉 환불이 성공적으로 처리되었습니다!"
- ✅ "환불 처리됨"
- ❌ "회원님의 정보가 안전하게 보관됩니다"
- ✅ "회원 정보 저장됨"

### 6.2 회원·강사 대상 자동 메시지 (카톡)
- **존댓말 + 이모티콘 두 번** 기본 톤
- 호감 톤이지만 과하지 않게
- 예: "다음 수업은 5월 18일 7시예요 :) 잊지 말고 꼭 와주세요 ✨"

### 6.3 에러 메시지
- 사람 말로. 다음 행동 제시
- ❌ "Error 500: Database connection failed"
- ✅ "지금 잠깐 연결이 안 돼요. 1분 뒤 다시 시도해주세요. 계속 안 되면 화면 새로고침해주세요."

### 6.4 빈 상태 (empty state)
- "데이터가 없습니다" 금지
- ✅ "아직 등록된 회원이 없어요. 우상단 '+ 회원 추가'로 시작해보세요."

## 7. 아이콘
- **lucide-react** 단일 라이브러리
- 16px / 20px / 24px 3 사이즈만 사용
- stroke-width 기본 1.75 (lucide 기본 2보다 살짝 가늘게 — 종이 톤과 어울림)

## 8. 반응형

| 브레이크포인트 | 너비 | 우선순위 |
|---|---|---|
| 모바일 | < 640px | 회원 목록·인박스 검토만 모바일 우선 |
| 태블릿 | 640~1024px | 일반 데스크탑 레이아웃 그대로 |
| 데스크탑 | ≥ 1024px | 1차 타깃 (원장은 데스크탑에서 카운터 운영) |

회원의 환불 시뮬레이션 화면은 **모바일 우선** (회원이 폰으로 본다).

## 9. 접근성 (WCAG 2.1 AA 노력)
- 본문 텍스트 대비비 4.5:1 이상 (paper + ink = 12:1 통과)
- 액센트 텍스트 (`text-clay` on `bg-paper`) = 5.8:1 통과
- 모든 interactive에 `focus-visible` 링 (`ring-clay ring-offset-2`)
- 키보드 트랩 X — 모달 ESC 종료 보장
- 인박스 단축키: `J/K` 위/아래, `Enter` 발송, `D` 검토 보류

## 10. 변경 이력
| 일자 | 버전 | 변경 |
|---|---|---|
| 2026-05-16 | v0.1 | 초안 작성 |
