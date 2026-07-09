# Execution Plan: agent-native-slides-editor

- PRD: .hoyeon/prd/agent-native-slides-editor/prd.md
- Status: ready
- Generated: 2026-07-09T06:42:49.302Z
- Nodes: 14
- Blocking gaps: 0
- Warnings: 6

## Ready Guidance

- Ready sequential: none
- Ready parallel groups: none

## Nodes

### N1. 모노레포 부트스트랩 + 최소 테스트 하네스(단위/통합/Playwright 실행 골격). Covers R1 기반, 전 V의 전제.

- Status: complete
- Source task: T1
- Owner: unassigned
- Depends on: none
- Write scope: deck.json, assets/, guide.md
- Parallel safe: yes
- Risk: medium
- Covers: R: R1; V: V1, V2
- Evidence:
  - 2026-07-09T06:50:38.460Z: pnpm workspaces 모노레포(schema/design-sets/renderer/server/editor/cli) 생성. pnpm build+typecheck+lint exit 0, pnpm test:schema 스모크 1 passed, pnpm test:e2e Playwright 스모크 1 passed (chromium). pnpm 스크립트 계약(build/typecheck/lint/test:schema|history|mcp|export|hook|e2e, dev) 확립.

### N2. deck.json 스키마 + 검증기 + 깨진 요소 표시 정책. Covers R1, AC1.

- Status: complete
- Source task: T2
- Owner: unassigned
- Depends on: none
- Write scope: deck.json
- Parallel safe: yes
- Risk: medium
- Covers: R: R1; AC: AC1; V: V1, V2
- Evidence:
  - 2026-07-09T06:55:25.683Z: packages/schema: deck.json zod 스키마+validateDeck(위치 특정 오류: path+slideId+elementId), parseDeckLenient(깨진 요소 격리 정책), ops(applyOps 원자 적용+inverse, 블라스트 반경 checkBlastRadius), diffDecks. pnpm test:schema 14 passed (유효/위반 픽스처: 타입/좌표/누락 ID/중복 ID/미지 토큰/캔버스). AC1 에디터 렌더링 부분은 T5에서 완성.

### N3. 공유 렌더러 (에디터 캔버스 = export HTML = PDF 원본). Covers R3, R10 기반.

- Status: complete
- Source task: T3
- Owner: unassigned
- Depends on: none
- Write scope: deck.json, assets/, guide.md
- Parallel safe: yes
- Risk: medium
- Covers: R: R3, R10; V: V1, V5, V6
- Evidence:
  - 2026-07-09T06:59:36.684Z: packages/renderer: 단일 렌더러 모듈(renderElement/renderSlide + renderExportDocument/renderPrintDocument, SLIDE_BASE_CSS 공유). 에디터/export/PDF가 같은 renderSlide를 소비하는 구조. 빌드+타입체크 exit 0. 소비자 연결은 T5(에디터 캔버스)/T10(export/PDF)에서 E2E 검증.

### N4. 디자인 셋 3종 (4층 전부) + init 셋 선택 + 테마 전환. Covers R2, AC2.

- Status: complete
- Source task: T4
- Owner: unassigned
- Depends on: none
- Write scope: deck.json, assets/, guide.md
- Parallel safe: yes
- Risk: medium
- Covers: R: R2; AC: AC2; V: V1, V2, V5
- Evidence:
  - 2026-07-09T07:35:38.480Z: 디자인 셋 3종(minimal-light/dark-tech/bold-business) × 4층(토큰/스타일 사전/레이아웃 템플릿 7종/에이전트 지침). init 셋 선택(--set + TTY 인터랙티브), 테마 전환 E2E(좌표 불변+색 변화+embed 배지). 샘플 덱 토큰 전용 검증 test:export passed. 시스템 폰트 스택만 사용(오프라인 번들 보장).

### N5. 캔버스 에디터 편집 기능 (이동/리사이즈/스냅, 인라인 텍스트, 멀티선택, 토큰 스타일, 팔레트, z-order, 슬라이드 조작, 정렬/분배). Covers R3, AC3.

- Status: complete
- Source task: T5
- Owner: unassigned
- Depends on: none
- Write scope: deck.json, assets/, guide.md
- Parallel safe: yes
- Risk: medium
- Covers: R: R3; AC: AC3; V: V1, V5
- Evidence:
  - 2026-07-09T07:31:33.182Z: packages/editor: 캔버스 에디터(드래그 이동+스냅 가이드, 리사이즈 핸들, 화살표 nudge, 인라인 텍스트 편집, shift+클릭/마퀴 멀티선택, 토큰 스타일 패널+hex 탈출구, 팔레트 추가/복제/삭제, z-order, 슬라이드 추가/복제/삭제/드래그 재정렬, 정렬/분배). pnpm test:e2e 18 passed — AC3 전 플로우, AC1 깨진 요소 렌더링 포함. ColorPicker remount 버그 발견·수정.

### N6. 편집 이벤트 로그 + 사람 레인 undo/redo + 에이전트 체크포인트 복원. Covers R4, AC4.

- Status: complete
- Source task: T6
- Owner: unassigned
- Depends on: none
- Write scope: deck.json, assets/, guide.md
- Parallel safe: yes
- Risk: medium
- Covers: R: R4; AC: AC4; V: V1, V3
- Evidence:
  - 2026-07-09T07:07:48.757Z: packages/schema/src/history.ts: 공통 이벤트 로그 HistoryLog(사람 레인 undo/redo, 에이전트 체크포인트+복원, 다이제스트 baseline, ranges diff 도출, 스냅샷 영속화). pnpm test:history 14 passed (레인 분리/대상 소멸 no-op/체크포인트 복원/다이제스트/diff 분류). 서버 /api/undo·redo·checkpoints/restore로 노출, 에디터 Cmd+Z 바인딩은 T5.

### N7. 데크 서버(단일 쓰기 큐, 헤드리스 기동) + MCP 서버(도구 세트, 블라스트 반경 강제, 다이제스트 조회/소비, 스크린샷). Covers R5, AC5, AC6.

- Status: complete
- Source task: T7
- Owner: unassigned
- Depends on: none
- Write scope: deck.json, assets/, guide.md
- Parallel safe: yes
- Risk: medium
- Covers: R: R5; AC: AC5, AC6; V: V1, V3, V4
- Evidence:
  - 2026-07-09T07:07:48.811Z: packages/server: DeckStore 단일 쓰기 큐(D1), BlastRadius 쓰기 시점 강제(D2), HTTP/WS API, MCP stdio 씬 클라이언트(get_deck/get_selection/apply_ops/get_screenshot/get_guidelines/get_user_changes/ack_user_changes/wait_for_prompt), 헤드리스 자동 기동(.pk/server.json 발견). pnpm test:mcp 12 passed — AC5 거부+덱 불변, AC6 소비 후 빈 결과, AC13 왕복/타임아웃, 스크린샷 PNG.

### N8. 선택 핀+메모 플로우 + 가이드 2층 편집 패널 + get_guidelines 병합. Covers R6, R7, AC7, AC8.

- Status: complete
- Source task: T8
- Owner: unassigned
- Depends on: none
- Write scope: deck.json, assets/, guide.md
- Parallel safe: yes
- Risk: medium
- Covers: R: R6, R7; AC: AC7, AC8; V: V1, V4
- Evidence:
  - 2026-07-09T07:31:33.237Z: 핀+메모 플로우(PromptBar) + 가이드 2층 편집 패널(GuidePanel) + get_selection/get_guidelines 병합. V4 (AC7 핀·메모 노출, AC8 전역+덱+디자인셋 병합) + E2E pin/guide 패널 테스트 passed.

### N9. CLI(init/serve/export) + 에셋 파이프라인(외부 이미지 로컬라이즈). Covers R8, R9, AC9.

- Status: complete
- Source task: T9
- Owner: unassigned
- Depends on: none
- Write scope: deck.json, assets/, guide.md
- Parallel safe: yes
- Risk: medium
- Covers: R: R8, R9; AC: AC9; V: V1, V6
- Evidence:
  - 2026-07-09T07:35:38.537Z: packages/cli: init(셋 선택+샘플 덱+guide.md+assets/), serve(에디터 정적 빌드 서빙+서버 재사용), export(bundle/pdf), mcp 서브커맨드. 에셋 파이프라인 localizeOpsAssets(외부 URL 자동 다운로드+상대경로 재작성, human/agent 공통). 빌드된 bin.js로 init/export/serve 스모크 통과, test:export AC9 passed.

### N10. Export 정적 번들 + PDF, 재생 모드 + 발표자 보기. Covers R10, R11, AC10, AC11.

- Status: complete
- Source task: T10
- Owner: unassigned
- Depends on: none
- Write scope: deck.json, assets/, guide.md
- Parallel safe: yes
- Risk: medium
- Covers: R: R10, R11; AC: AC10, AC11; V: V1, V5, V6
- Evidence:
  - 2026-07-09T07:35:38.593Z: Export 정적 번들(자기완결, Playwright 외부요청 0 검증, 뷰어 키보드 내비) + PDF(Chromium 인쇄, pdf-lib 페이지 수=슬라이드 수 검증). 재생 모드(풀스크린+키보드) + 발표자 보기(노트+다음 슬라이드+BroadcastChannel 동기화) E2E passed. 단일 렌더러 공유.

### N11. Claude Code hook 스니펫 + 에이전트용 SKILL/README 문서 (대기 모드 사용법 포함). Covers R12, AC12.

- Status: complete
- Source task: T11
- Owner: unassigned
- Depends on: none
- Write scope: deck.json, assets/, guide.md
- Parallel safe: yes
- Risk: medium
- Covers: R: R12; AC: AC12; V: V1, V7
- Evidence:
  - 2026-07-09T07:38:19.508Z: packages/cli/hooks/inject-digest.mjs(SessionStart 스니펫, .pk/digest.json 단독 판독, 무소음 종료) + DeckStore digest 사이드카 영속화. pnpm test:hook 4 passed (픽스처 단독 실행 + 실편집 E2E). README.md(설치/MCP 설정/hook 스니펫) + agent/SKILL.md(도구/블라스트 반경/대기 모드 타임아웃-재호출 패턴 명시).

### N12. 검증 일괄 실행 + 사람 검증 준비(에이전트로 실제 샘플 덱 1개 생성해 마감 시나리오 세팅). 순수 검증 태스크.

- Status: complete
- Source task: T12
- Owner: unassigned
- Depends on: none
- Write scope: deck.json, assets/, guide.md
- Parallel safe: yes
- Risk: medium
- Covers: unmapped
- Evidence:
  - 2026-07-09T07:44:19.269Z: V1~V7 verify-run 전부 pass(명령 로그+Playwright 스크린샷/리포트+export 번들/PDF 아티팩트 등록). 사람 검증 준비: examples/agent-generated-deck(에이전트 레인 apply_ops 3배치로 생성한 6슬라이드 실덱, 체크포인트 3개) + 스크린샷 3장 + 'pnpm --filter presentation-king exec node dist/bin.js serve examples/agent-generated-deck'로 마감 시나리오 실행 가능

### N13. 대기 모드: 웹 에디터 프롬프트 입력창 + 데크 서버 프롬프트 큐 + wait_for_prompt MCP 도구(타임아웃-재호출 패턴). Covers R13, AC13.

- Status: complete
- Source task: T13
- Owner: unassigned
- Depends on: none
- Write scope: deck.json, assets/, guide.md
- Parallel safe: yes
- Risk: medium
- Covers: R: R13; AC: AC13; V: V4
- Evidence:
  - 2026-07-09T07:31:33.293Z: 대기 모드: 에디터 프롬프트 입력창(큐잉/전달 표시, agent waiting 인디케이터) + 서버 프롬프트 큐(waitForPrompt 타임아웃-재호출) + wait_for_prompt MCP 도구. V4 왕복/타임아웃 + E2E queued→wait 수신 테스트 passed (AC13).

### N14. 변경 diff 뷰: 이벤트 로그 기반 시맨틱 diff 계산 + 변경 목록/캔버스 하이라이트/이전 상태 미리보기 UI. Covers R14, AC14.

- Status: complete
- Source task: T14
- Owner: unassigned
- Depends on: none
- Write scope: deck.json, assets/, guide.md
- Parallel safe: yes
- Risk: medium
- Covers: R: R14; AC: AC14; V: V3, V5
- Evidence:
  - 2026-07-09T07:31:33.349Z: diff 뷰: HistoryLog.ranges() 이벤트 로그 도출 시맨틱 diff + DiffPanel(변경 목록/체크포인트·세션 구분) + 캔버스 하이라이트 + 이전 상태 미리보기 토글. V3 분류 단위테스트 + E2E AC14 시나리오 passed.

## Rollups

- T1: nodes N1; AC none; Verification V1, V2
- T2: nodes N2; AC AC1; Verification V1, V2
- T3: nodes N3; AC none; Verification V1, V5, V6
- T4: nodes N4; AC AC2; Verification V1, V2, V5
- T5: nodes N5; AC AC3; Verification V1, V5
- T6: nodes N6; AC AC4; Verification V1, V3
- T7: nodes N7; AC AC5, AC6; Verification V1, V3, V4
- T8: nodes N8; AC AC7, AC8; Verification V1, V4
- T9: nodes N9; AC AC9; Verification V1, V6
- T10: nodes N10; AC AC10, AC11; Verification V1, V5, V6
- T11: nodes N11; AC AC12; Verification V1, V7
- T12: nodes N12; AC none; Verification none
- T13: nodes N13; AC AC13; Verification V4
- T14: nodes N14; AC AC14; Verification V3, V5

## Trace Matrix

- T1: N N1; R R1; AC none; required V V1, V2; optional V none
- T2: N N2; R R1; AC AC1; required V V1, V2; optional V none
- T3: N N3; R R3, R10; AC none; required V V1, V5, V6; optional V none
- T4: N N4; R R2; AC AC2; required V V1, V2, V5; optional V none
- T5: N N5; R R3; AC AC3; required V V1, V5; optional V none
- T6: N N6; R R4; AC AC4; required V V1, V3; optional V none
- T7: N N7; R R5; AC AC5, AC6; required V V1, V3, V4; optional V none
- T8: N N8; R R6, R7; AC AC7, AC8; required V V1, V4; optional V none
- T9: N N9; R R8, R9; AC AC9; required V V1, V6; optional V none
- T10: N N10; R R10, R11; AC AC10, AC11; required V V1, V5, V6; optional V none
- T11: N N11; R R12; AC AC12; required V V1, V7; optional V none
- T12: N N12; R none; AC none; required V none; optional V none
- T13: N N13; R R13; AC AC13; required V V4; optional V none
- T14: N N14; R R14; AC AC14; required V V3, V5; optional V none

## Gaps

- warning: task_without_acceptance_mapping T1 - Task has no acceptance-criterion mapping
- warning: task_without_acceptance_mapping T3 - Task has no acceptance-criterion mapping
- warning: task_without_requirement T12 - Task has no explicit requirement mapping
- warning: task_without_acceptance_mapping T12 - Task has no acceptance-criterion mapping
- warning: weak_graph_no_dependencies execution-plan - Execution plan has five or more nodes and no dependencies; confirm this is genuinely parallelizable or record a deviation
- warning: weak_graph_repeated_write_scope execution-plan - Most execution nodes share the same write scope (deck.json
assets/
guide.md); narrow scopes before relying on parallel guidance
