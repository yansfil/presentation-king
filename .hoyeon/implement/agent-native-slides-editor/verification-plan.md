# Verification Plan: agent-native-slides-editor

- Status: ready
- Generated: 2026-07-09T06:42:41.879Z
- PRD: .hoyeon/prd/agent-native-slides-editor/prd.md

## Environment

- Package manager: unknown
- Browser tool: chromux
- Server strategy: no dev server script detected
- Service strategy: use repo-local dev/test commands; ask if services are required
- DB strategy: no DB surface detected

## Test Mode Contract

- build/static: required=yes; blockable=no; covers=타입체크/빌드/린트 리포 건강; human=none
- automated behavior: required=yes; blockable=no; covers=스키마, ops/히스토리, MCP, export의 회귀; human=none
- browser/runtime: required=yes; blockable=no; covers=에디터 핵심 편집 플로우와 재생/발표자 보기; human=최종 UX 손맛 판단은 사람

## Checks

### VP1. V1 - command

- Level: General
- Source: verification_matrix
- Test mode: build/static
- Tool: verify-run
- Command: `pnpm build && pnpm typecheck && pnpm lint`
- Covers: R: R1, R2, R3, R4, R5, R6, R7, R8, R9, R10, R11, R12
- Artifacts: command-log
- Pass criteria: 모두 exit 0
- Required for done: yes
- Can be blocked: no
- Contract method: `pnpm build && pnpm typecheck && pnpm lint`
- Contract artifact: command-log
- Contract environment: local shell (Node 20+, pnpm)
- Status: planned

### VP2. V2 - automated

- Level: General
- Source: verification_matrix
- Test mode: automated behavior
- Tool: verify-run
- Command: `pnpm test:schema`
- Covers: R: R1; AC: AC1, AC2
- Artifacts: command-log
- Pass criteria: exit 0, 유효/위반 케이스 각각 1개 이상 포함
- Required for done: yes
- Can be blocked: no
- Contract method: `pnpm test:schema` (vitest - 검증기 유효/위반 픽스처)
- Contract artifact: command-log
- Contract environment: local shell
- Status: planned

### VP3. V3 - automated

- Level: General
- Source: verification_matrix
- Test mode: automated behavior
- Tool: verify-run
- Command: `pnpm test:history`
- Covers: R: R4, R14; AC: AC4, AC6, AC14
- Artifacts: command-log
- Pass criteria: exit 0, AC4·AC6·AC14 분류 시나리오 테스트 존재
- Required for done: yes
- Can be blocked: no
- Contract method: `pnpm test:history` (vitest - 이벤트 로그/undo 레인/체크포인트/다이제스트/diff 계산 단위 테스트)
- Contract artifact: command-log
- Contract environment: local shell
- Status: planned

### VP4. V4 - automated

- Level: General
- Source: verification_matrix
- Test mode: automated behavior
- Tool: verify-run
- Command: `pnpm test:mcp`
- Covers: R: R5, R6, R7, R13; AC: AC5, AC6, AC7, AC8, AC13
- Artifacts: command-log
- Pass criteria: exit 0, AC5 거부·AC13 왕복 케이스 포함
- Required for done: yes
- Can be blocked: no
- Contract method: `pnpm test:mcp` (데크 서버+MCP 통합 테스트 - 블라스트 반경 거부, 선택/가이드 노출, 다이제스트 소비, wait_for_prompt 왕복/타임아웃)
- Contract artifact: command-log
- Contract environment: local shell (헤드리스 데크 서버 자동 기동)
- Status: planned

### VP5. V5 - browser

- Level: General
- Source: verification_matrix
- Test mode: browser/runtime
- Tool: chromux
- Target: browser target URL must be supplied
- Covers: R: R3, R11, R14; AC: AC2, AC3, AC11, AC14
- Artifacts: screenshot, console-log
- Pass criteria: exit 0, 편집 12종 중 핵심 플로우·테마 전환·재생/발표자 보기·diff 뷰 통과
- Required for done: yes
- Can be blocked: no
- Contract method: `pnpm dev`로 에디터 기동(기본 http://localhost:5173) 후 `pnpm test:e2e` (Playwright)
- Contract artifact: playwright-report + 스크린샷
- Contract environment: local shell + Chromium (Playwright가 dev 서버 자동 기동 허용)
- Status: planned
- Notes:
  - No package.json dev script detected; target URL/server startup must be supplied before runtime QA.

### VP6. V6 - automated

- Level: General
- Source: verification_matrix
- Test mode: automated behavior
- Tool: verify-run
- Command: `pnpm test:export`
- Covers: R: R9, R10; AC: AC9, AC10
- Artifacts: command-log
- Pass criteria: exit 0
- Required for done: yes
- Can be blocked: no
- Contract method: `pnpm test:export` (export 번들 외부요청 0 검사, PDF 페이지 수 = 슬라이드 수, 이미지 로컬라이즈)
- Contract artifact: command-log + 번들/PDF 산출물
- Contract environment: local shell + Chromium(PDF)
- Status: planned

### VP7. V7 - automated

- Level: General
- Source: verification_matrix
- Test mode: automated behavior
- Tool: verify-run
- Command: `pnpm test:hook`
- Covers: R: R12; AC: AC12
- Artifacts: command-log
- Pass criteria: exit 0, 요약 텍스트 출력 확인
- Required for done: yes
- Can be blocked: no
- Contract method: `pnpm test:hook` (hook 스니펫 스크립트를 픽스처 다이제스트로 단독 실행)
- Contract artifact: command-log
- Contract environment: local shell
- Status: planned

## Acceptance Coverage

- AC1: covered (VP2) - 스키마 위반 deck.json(잘못된 타입/좌표/누락 ID/미지 토큰)에 검증기가 위치 특정 오류를 반환하고, 유효 파일은 통과한다. 위반 파일을 열면 에디터가 깨진 요소 표시 상태로 렌더링된다.
- AC2: covered (VP2, VP5) - `init`에서 3종 셋을 선택할 수 있고, 생성된 샘플 덱은 토큰 참조만 사용하며, 테마 전환 시 요소 좌표/레이아웃은 유지된 채 색/타이포만 바뀐다. html-embed 요소는 "테마 미적용"으로 표시된다.
- AC3: covered (VP5) - 편집 기능 1~7, 9, 10이 에디터에서 마우스/키보드로 수행되고, 각 편집이 deck.json 파일에 반영된다.
- AC4: covered (VP3) - Cmd+Z는 직전 사람 편집만 되돌리고 에이전트 변경에는 영향을 주지 않으며, 에이전트 변경은 체크포인트 목록에서 선택 복원으로 되돌려진다.
- AC5: covered (VP4) - 핀 선택이 있는 상태에서 핀 밖 요소를 대상으로 한 apply_ops는 거부되어 오류를 반환하고 덱은 변하지 않는다. 핀이 없으면 덱 전체 ops가 허용된다.
- AC6: covered (VP3, VP4) - 사람이 편집한 뒤 에이전트가 다이제스트를 조회하면 마지막 체크포인트 이후의 변경 요약(요소 ID, 변경 종류)을 받고, 소비 후 재조회하면 빈 결과를 받는다.
- AC7: covered (VP4) - 에디터에서 핀한 선택(요소/페이지)과 메모가 get_selection 응답에 그대로 나타난다.
- AC8: covered (VP4) - get_guidelines 응답에 전역 가이드 + 덱 가이드 + 현재 디자인 셋의 에이전트 지침이 병합되어 반환된다.
- AC9: covered (VP6) - 외부 URL 이미지를 (에디터 또는 apply_ops로) 삽입하면 `assets/`로 다운로드되고 deck.json 참조가 상대경로로 저장된다.
- AC10: covered (VP6) - export된 정적 번들은 오프라인(외부 네트워크 요청 0)에서 렌더되고, PDF는 슬라이드 수와 동일한 페이지로 생성된다.
- AC11: covered (VP5) - 재생 모드가 풀스크린+키보드 넘김으로 동작하고, 발표자 보기에 노트와 다음 슬라이드가 표시된다.
- AC12: covered (VP7) - hook 스니펫을 설치하면 미소비 다이제스트가 있을 때 세션 시작 시 요약 텍스트가 주입된다 (스니펫 스크립트 단독 실행으로 검증 가능).
- AC13: covered (VP4) - 에이전트가 wait_for_prompt를 호출하고 대기 중일 때 웹 에디터에서 프롬프트를 입력하면, 도구가 해당 텍스트와 핀 선택 정보를 반환한다. 입력이 없으면 정의된 타임아웃 후 "no prompt" 응답으...
- AC14: covered (VP3, VP5) - 에이전트가 apply_ops로 변경을 만들면 해당 체크포인트의 diff 뷰에 변경 요소 목록이 나타나고, 캔버스에서 변경 요소가 하이라이트되며, 이전 상태 미리보기 토글이 동작한다. diff 계산 함수는 요소 ...

## Gaps

- warning: browser-server-missing environment - Browser QA is required but no obvious app startup was detected (no dev/start/serve/preview script or docker-compose); confirm a startup command before browser verification
