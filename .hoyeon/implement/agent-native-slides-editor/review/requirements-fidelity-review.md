# Requirements Fidelity Review — agent-native-slides-editor

- Reviewer: main agent (per fulfill skill default; no sidecar requested)
- Date: 2026-07-09

## Intent Sources Read

- `.hoyeon/prd/agent-native-slides-editor/prd.md` (승인 PRD 전문)
- `.hoyeon/intake/agent-native-slides-editor/prd-handoff.md` (인테이크 핸드오프 150줄 전문)
- `.hoyeon/intake/agent-native-slides-editor/qa-log.md` (존재 확인; 핸드오프가 정본 요약)
- `source_clarity: none` (PRD frontmatter — clarify 산출물 없음)
- `.hoyeon/implement/agent-native-slides-editor/` state.json / verification-plan.md / execution-plan.md / context-notes.md / artifacts/manifest.jsonl 및 등록 아티팩트(명령 로그 8, 스크린샷 22, Playwright 리포트 1, export 산출물 2)
- 현재 워크트리 소스 (packages/*, e2e/*, agent/*, README.md)

## Original Intent Vs Implementation

사용자의 핵심 의도(인테이크 Clear Outcome): "에이전트가 MCP로 쓰는 deck.json 씬그래프 + 로컬 웹 에디터로 사람이 직접 마감 + 블라스트 반경 보장 + 디자인 셋 3종 + 정적 번들/PDF export, BYO-Agent 무료 도구, 에디터에 AI 미내장."

- deck.json 씬그래프 source of truth: `packages/schema`(1280×720 리터럴 강제, 절대좌표, 안정 ID, text/image/shape/html-embed, 토큰 참조) — 구현·검증됨(V2). HTML은 렌더 산출물로만 존재(renderer).
- MCP 주경로: `packages/server/src/mcp.ts` 9개 도구. 파일 직접 수정은 예외 경로로만: 로드 시 검증기 격리(BrokenElement), 에디터 표시, persist 시 원본 보존(파괴 없음) — V2+V5(AC1) 검증. 파일 수정을 1급 경로로 승격하지 않음(거부된 대안 유지).
- 블라스트 반경 쓰기 시점 강제: `checkBlastRadius`가 DeckStore.applyAgent(단일 쓰기 큐 내부)에서 실행 — 사용자가 파일 규약 대신 MCP를 택한 이유(강제력)가 실제로 구현의 중심에 있음. V4에서 거부+덱 불변을 바이트 비교로 증명.
- 에디터 AI 미내장: 에디터 코드에 모델/추론 없음. 프롬프트 바는 외부 에이전트로의 전달 장치일 뿐(R13 의도 그대로).
- BYO-Agent 포지셔닝: README가 "no built-in AI, your existing agent subscription" 명시.
- 품질 우선순위 ①에디터 UX: 스냅 가이드, 임시 드래그 프리뷰(리렌더 없는 transform), 인라인 편집, ColorPicker remount 버그 수정 등 UX 품질 투자 확인. 최종 손맛 판단은 H2(사람)로 남음 — 과대보고 아님.

## Decision Trace

사용자 결정/수용 제안(PRD §4.3 + 인테이크 핸드오프) 전수 대조:

| 결정 | 구현 상태 |
| --- | --- |
| CLI+로컬 웹 에디터 채택, 데스크톱/호스팅 거부 | ✓ CLI(init/serve/export/mcp) + 로컬 서버. 데스크톱/호스팅 코드 없음 |
| JSON 씬그래프 채택, "HTML+data-id"/"병행" 거부 | ✓ deck.json 단일. 병행 경로 없음 |
| MCP 주경로(사용자가 파일 규약 뒤집음), 파일 수정은 감지/복구만 | ✓ V4. 격리+보존+표시만, 자동 병합 없음 |
| 편집 12종(발표자 보기 사용자 추가 포함) | ✓ 12종 전부 (V5 18 tests + Cmd+A 페이지 전체 선택 포함) |
| 디자인 셋 3종×4층, 레이아웃은 번들+스키마 독립 레이어, 중간 전환은 테마만 | ✓ 3종×4층. `slide.layout`은 독립 필드, 테마 전환은 set_theme(토큰+스타일만). 레이아웃 재배치 전환 없음 |
| 가이드 2층(전역+덱) 채택 | ✓ D5 위치 그대로(`~/.presentation-king/guide.md`, `<deck>/guide.md`) + 패널 편집 + 병합 |
| export 정적 번들 + PDF(사용자 상향), PPTX 제외 | ✓ V6. PPTX 없음 |
| 편집 세션+다이제스트+hook (사용자 발제) | ✓ V3/V4/V7 |
| 사람-퍼스트 undo 레인 분리 | ✓ V3/V5(AC4). 완화 없음 |
| 네이밍 보류(작업명 유지) | ✓ presentation-king 유지, H4로 남김 |
| delivery local | ✓ PR 자동화 없음 |
| 대기 모드: wait_for_prompt 블로킹+타임아웃-재호출, 트리거는 에이전트 측, headless 스폰/tmux 주입 거부 | ✓ V4 왕복/타임아웃. SKILL.md에 재호출 패턴 명시. tmux/스폰 없음 |
| diff 뷰: 체크포인트/편집 세션 단위 시맨틱 diff | ✓ V3 분류 + V5 UI(목록/하이라이트/이전 상태 토글), 이벤트 로그에서 도출 |

거부된 것 중 재유입된 것: 없음. Non-goal 9종 모두 부재 확인(호스팅/PPTX/협업/애니메이션/펜/셀 편집/데스크톱/내장 AI/레이아웃 전환).

## Structure Lock (PRD §5)

- TS 모노레포 경계: schema / design-sets(경계 신호의 세분화) / renderer / server(+MCP) / editor / cli — 승인 구조와 일치.
- 단일 렌더러: 에디터 캔버스(`CanvasStage`의 `renderSlide` innerHTML), export(`renderExportDocument`), PDF(`renderPrintDocument`), MCP 스크린샷까지 전부 `packages/renderer`의 같은 renderSlide 소비. 드리프트 원천 차단 확인.
- 단일 데크 서버+단일 쓰기 큐(D1): `DeckStore.enqueue` 프라미스 체인으로 사람 op/에이전트 op/undo/복원 직렬화. MCP는 얇은 클라이언트(HTTP 루프백), 데크 서버 없으면 헤드리스 자동 기동 — V4가 "에디터 미기동" 상태로 통과함으로써 증명.
  - 구현 세부: 스폰 대신 인프로세스 헤드리스 기동(접근은 여전히 HTTP 경유, 큐 단일성 보존). D1 의도(에디터 없이 apply_ops 동작) 충족. MCP 프로세스 수명에 서버가 묶이는 미세 이슈는 context-notes에 기록, v1 수용 가능.
- 공통 이벤트 로그: undo 레인/체크포인트/다이제스트/diff가 전부 `HistoryLog` 하나에서 도출(V3).
- 파일 경계: deck.json+assets/+guide.md, 외부 이미지 자동 로컬라이즈(V6), 외부 서비스/DB/텔레메트리 없음(의존성 목록 확인: zod/ws/mcp-sdk/playwright/react 계열만).

## Guardrails (PRD §11)

- 스코프 확장 없음, non-goal 유입 없음 — 확인.
- 블라스트 반경/undo 레인 완화 없음 — 완화 편의 코드 없음(V4 거부 시 배치 전체 원자 거부).
- 외부 서비스 도입 없음(이미지 다운로드 제외) — fetch 사용처는 로컬 루프백+이미지 로컬라이즈뿐.
- 에이전트/모델명 커밋·주석·문서 메타 미포함 — 소스 grep으로 확인(제품명/기능 설명뿐).

## Verification Intent Checklist

| V | Pass Intent (PRD) | Covers | 검토한 등록 아티팩트 | 판정 | 갭 |
| --- | --- | --- | --- | --- | --- |
| V1 | `pnpm build && pnpm typecheck && pnpm lint` 모두 exit 0 | R1-R12 | `artifacts/logs/V1-2026-07-09T07-46-26-241Z.log` (전 패키지 build/typecheck Done + eslint 무오류, exit 0) | PASS | 없음. 첫 실행 실패(신규 스크립트 lint) → 수정 후 재실행 이력 정직 기록 |
| V2 | exit 0 + 유효/위반 케이스 각 1개 이상 | R1, AC1, AC2 토큰 규칙 | `logs/V2-*.log` (14 tests: 유효 2 + 위반 7종 + lenient 3 + 스모크) | PASS | 없음 |
| V3 | exit 0 + AC4·AC6·AC14 분류 시나리오 존재 | R4, R14, AC4, AC6, AC14 계산 | `logs/V3-*.log` (14 tests: 레인 분리/대상 소멸 no-op/체크포인트 복원/다이제스트 소비/추가·삭제·이동·스타일 분류/ranges) | PASS | 없음 |
| V4 | exit 0 + AC5 거부·AC13 왕복 케이스 포함 | R5-R7, R13, AC5-AC8, AC13 | `logs/V4-*.log` (12 tests, 헤드리스 자동 기동 토폴로지에서 실행: 거부+덱 불변, 선택/가이드, 다이제스트, wait_for_prompt 왕복/타임아웃, PNG 스크린샷) | PASS | 없음 |
| V5 | exit 0 + 핵심 편집 플로우·테마 전환·재생/발표자·diff 뷰 통과, playwright-report+스크린샷 | R3, R11, R14, AC2 UI, AC3, AC11, AC14 UI | `logs/V5-2026-07-09T07-46-34-501Z.log` (18/18 passed), `artifacts/browser/playwright-report.html`, 테스트별 종료 스크린샷 18장, 에디터 전체 UI 1장 | PASS | 명령 형태 편차(D1, webServer가 pnpm dev 자동 기동 — PRD Environment가 명시 허용). 커버리지 손실 없음 |
| V6 | exit 0 + 번들 외부요청 0, PDF 페이지=슬라이드, 로컬라이즈 | R9, R10, AC9, AC10 | `logs/V6-*.log` (4 tests: request 추적 0건, pdf-lib 페이지 수, assets/ 재작성, init 토큰 전용), `artifacts/export/bundle/index.html`, `artifacts/export/agent-generated-deck.pdf` (6p) | PASS | 없음 |
| V7 | exit 0 + 요약 텍스트 출력 확인 | R12, AC12 | `logs/V7-*.log` (4 tests: 픽스처 단독 실행 출력, 무소음 케이스 2종, 실편집 E2E) | PASS | 없음 |

각 AC(1~14)는 위 V 매핑으로 전부 실증되었고, `state.json`의 AC 증거 문자열이 실제 아티팩트 내용과 일치함을 대조 확인했다.

## Coverage Judgment

- Requirements: R1~R14 전부 구현·검증됨 (R1:V2, R2:V6+V5, R3:V5, R4:V3+V5, R5:V4, R6:V4+V5, R7:V4+V5, R8:CLI 스모크+V6, R9:V6, R10:V6, R11:V5, R12:V7, R13:V4+V5, R14:V3+V5). 미구현/희석 없음.
- Acceptance Criteria: AC1~AC14 전부 met, 각 AC 증거가 등록 아티팩트(명령 로그/스크린샷/리포트/export 산출물)로 뒷받침됨. 셀프 서술만으로 met 처리된 AC 없음.
- User-visible behavior: CLI 4커맨드(init/serve/export/mcp), 에디터 전 편집 기능 12종+diff 뷰+대기 모드 프롬프트 바+가이드 패널+체크포인트 패널, MCP 도구 9종, hook 스니펫 — 전부 실행 가능 상태로 확인(스크린샷·E2E·CLI 스모크).
- Non-goals and rejected options: non-goal 9종 및 거부 대안(파일 규약 주경로, MCP+파일 병행, 셋 1/5종, 레이아웃 전환, PPTX, headless 스폰/tmux 주입) 재유입 없음.
- Human verification: H1(셋 시각 품질)/H2(손맛)/H3(프롬프트 없는 마감)/H4(네이밍) 미판정으로 열려 있음. H3용 실덱(examples/agent-generated-deck, 에이전트 레인 3배치 생성)과 실행 방법 준비 완료. 결과 보고는 이를 완료로 흡수하지 않아야 함.

## Findings

1. (minor, 수용) R6의 "구간" 핀: 서버 모델은 `slideIds[]`로 슬라이드 범위 핀을 지원하지만 에디터 UI는 요소 핀/현재 슬라이드 핀만 노출. AC7 계약(요소/페이지+메모)은 충족. 후속 후보로 기록.
2. (minor, 수용) MCP 인프로세스 헤드리스 기동의 수명 결합(context-notes 기록). D1 의도 충족, 구조 변경 아님.
3. (info) D6 성능 봉투(50슬라이드/100요소, PDF 30초)는 목표치로 자동 게이트가 아니며 미측정. PRD §10이 "미달 시 성능 작업 대응"으로 규정 — 미완료 항목 아님, 후속 후보로 보고 필요.
4. (info) H1(디자인 셋 시각 품질)·H2(손맛)·H3(프롬프트 없는 마감)·H4(네이밍)는 사람 게이트로 남아 있고, 결과 보고서가 이를 Done으로 흡수하지 않는지 최종 보고에서 확인해야 함 — 현 상태 보고 계획은 "사람 검증 준비됨"으로 올바름.

과대보고(overclaimed Done) 없음: 모든 '완료'는 아티팩트 기반이며, 사람 게이트는 열린 채 보고된다.

## Verdict

의도 훼손, AC 희석, 숨은 스코프, 승인 결정 뒤집기 없음. 발견 사항은 전부 minor/수용 수준이며 최종 보고서에 후속 후보로 명시하는 조건으로 통과.

Status: PASS
