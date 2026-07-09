# Implementation Result: agent-native-slides-editor

Status: complete

PRD: .hoyeon/prd/agent-native-slides-editor/prd.md
Receipt: .hoyeon/implement/agent-native-slides-editor/receipt.json

## Execution Plan

- Status: ready
- Nodes: 14
- Open nodes: 0
- Artifact: .hoyeon/implement/agent-native-slides-editor/execution-plan.md
- N1: complete - 모노레포 부트스트랩 + 최소 테스트 하네스(단위/통합/Playwright 실행 골격). Covers R1 기반, 전 V의 전제. (source: T1, risk: medium, parallelSafe: yes)
- N2: complete - deck.json 스키마 + 검증기 + 깨진 요소 표시 정책. Covers R1, AC1. (source: T2, risk: medium, parallelSafe: yes)
- N3: complete - 공유 렌더러 (에디터 캔버스 = export HTML = PDF 원본). Covers R3, R10 기반. (source: T3, risk: medium, parallelSafe: yes)
- N4: complete - 디자인 셋 3종 (4층 전부) + init 셋 선택 + 테마 전환. Covers R2, AC2. (source: T4, risk: medium, parallelSafe: yes)
- N5: complete - 캔버스 에디터 편집 기능 (이동/리사이즈/스냅, 인라인 텍스트, 멀티선택, 토큰 스타일, 팔레트, z-order, 슬라이드 조작, 정렬/분배). Covers R3, AC3. (source: T5, risk: medium, parallelSafe: yes)
- N6: complete - 편집 이벤트 로그 + 사람 레인 undo/redo + 에이전트 체크포인트 복원. Covers R4, AC4. (source: T6, risk: medium, parallelSafe: yes)
- N7: complete - 데크 서버(단일 쓰기 큐, 헤드리스 기동) + MCP 서버(도구 세트, 블라스트 반경 강제, 다이제스트 조회/소비, 스크린샷). Covers R5, AC5, AC6. (source: T7, risk: medium, parallelSafe: yes)
- N8: complete - 선택 핀+메모 플로우 + 가이드 2층 편집 패널 + get_guidelines 병합. Covers R6, R7, AC7, AC8. (source: T8, risk: medium, parallelSafe: yes)
- N9: complete - CLI(init/serve/export) + 에셋 파이프라인(외부 이미지 로컬라이즈). Covers R8, R9, AC9. (source: T9, risk: medium, parallelSafe: yes)
- N10: complete - Export 정적 번들 + PDF, 재생 모드 + 발표자 보기. Covers R10, R11, AC10, AC11. (source: T10, risk: medium, parallelSafe: yes)
- N11: complete - Claude Code hook 스니펫 + 에이전트용 SKILL/README 문서 (대기 모드 사용법 포함). Covers R12, AC12. (source: T11, risk: medium, parallelSafe: yes)
- N12: complete - 검증 일괄 실행 + 사람 검증 준비(에이전트로 실제 샘플 덱 1개 생성해 마감 시나리오 세팅). 순수 검증 태스크. (source: T12, risk: medium, parallelSafe: yes)
- N13: complete - 대기 모드: 웹 에디터 프롬프트 입력창 + 데크 서버 프롬프트 큐 + wait_for_prompt MCP 도구(타임아웃-재호출 패턴). Covers R13, AC13. (source: T13, risk: medium, parallelSafe: yes)
- N14: complete - 변경 diff 뷰: 이벤트 로그 기반 시맨틱 diff 계산 + 변경 목록/캔버스 하이라이트/이전 상태 미리보기 UI. Covers R14, AC14. (source: T14, risk: medium, parallelSafe: yes)

## Task Graph

- Status: complete
- Nodes: 54
- Edges: 222
- Open nodes: 0
- Artifact: .hoyeon/implement/agent-native-slides-editor/taskgraph.md
## Tasks

- T1: complete - 모노레포 부트스트랩 + 최소 테스트 하네스(단위/통합/Playwright 실행 골격). Covers R1 기반, 전 V의 전제.
- T2: complete - deck.json 스키마 + 검증기 + 깨진 요소 표시 정책. Covers R1, AC1.
- T3: complete - 공유 렌더러 (에디터 캔버스 = export HTML = PDF 원본). Covers R3, R10 기반.
- T4: complete - 디자인 셋 3종 (4층 전부) + init 셋 선택 + 테마 전환. Covers R2, AC2.
- T5: complete - 캔버스 에디터 편집 기능 (이동/리사이즈/스냅, 인라인 텍스트, 멀티선택, 토큰 스타일, 팔레트, z-order, 슬라이드 조작, 정렬/분배). Covers R3, AC3.
- T6: complete - 편집 이벤트 로그 + 사람 레인 undo/redo + 에이전트 체크포인트 복원. Covers R4, AC4.
- T7: complete - 데크 서버(단일 쓰기 큐, 헤드리스 기동) + MCP 서버(도구 세트, 블라스트 반경 강제, 다이제스트 조회/소비, 스크린샷). Covers R5, AC5, AC6.
- T8: complete - 선택 핀+메모 플로우 + 가이드 2층 편집 패널 + get_guidelines 병합. Covers R6, R7, AC7, AC8.
- T9: complete - CLI(init/serve/export) + 에셋 파이프라인(외부 이미지 로컬라이즈). Covers R8, R9, AC9.
- T10: complete - Export 정적 번들 + PDF, 재생 모드 + 발표자 보기. Covers R10, R11, AC10, AC11.
- T11: complete - Claude Code hook 스니펫 + 에이전트용 SKILL/README 문서 (대기 모드 사용법 포함). Covers R12, AC12.
- T12: complete - 검증 일괄 실행 + 사람 검증 준비(에이전트로 실제 샘플 덱 1개 생성해 마감 시나리오 세팅). 순수 검증 태스크.
- T13: complete - 대기 모드: 웹 에디터 프롬프트 입력창 + 데크 서버 프롬프트 큐 + wait_for_prompt MCP 도구(타임아웃-재호출 패턴). Covers R13, AC13.
- T14: complete - 변경 diff 뷰: 이벤트 로그 기반 시맨틱 diff 계산 + 변경 목록/캔버스 하이라이트/이전 상태 미리보기 UI. Covers R14, AC14.

## Acceptance Criteria

- AC1: met - 스키마 위반 deck.json(잘못된 타입/좌표/누락 ID/미지 토큰)에 검증기가 위치 특정 오류를 반환하고, 유효 파일은 통과한다. 위반 파일을 열면 에디터가 깨진 요소 표시 상태로 렌더링된다.
- AC2: met - `init`에서 3종 셋을 선택할 수 있고, 생성된 샘플 덱은 토큰 참조만 사용하며, 테마 전환 시 요소 좌표/레이아웃은 유지된 채 색/타이포만 바뀐다. html-embed 요소는 "테마 미적용"으로 표시된다.
- AC3: met - 편집 기능 1~7, 9, 10이 에디터에서 마우스/키보드로 수행되고, 각 편집이 deck.json 파일에 반영된다.
- AC4: met - Cmd+Z는 직전 사람 편집만 되돌리고 에이전트 변경에는 영향을 주지 않으며, 에이전트 변경은 체크포인트 목록에서 선택 복원으로 되돌려진다.
- AC5: met - 핀 선택이 있는 상태에서 핀 밖 요소를 대상으로 한 apply_ops는 거부되어 오류를 반환하고 덱은 변하지 않는다. 핀이 없으면 덱 전체 ops가 허용된다.
- AC6: met - 사람이 편집한 뒤 에이전트가 다이제스트를 조회하면 마지막 체크포인트 이후의 변경 요약(요소 ID, 변경 종류)을 받고, 소비 후 재조회하면 빈 결과를 받는다.
- AC7: met - 에디터에서 핀한 선택(요소/페이지)과 메모가 get_selection 응답에 그대로 나타난다.
- AC8: met - get_guidelines 응답에 전역 가이드 + 덱 가이드 + 현재 디자인 셋의 에이전트 지침이 병합되어 반환된다.
- AC9: met - 외부 URL 이미지를 (에디터 또는 apply_ops로) 삽입하면 `assets/`로 다운로드되고 deck.json 참조가 상대경로로 저장된다.
- AC10: met - export된 정적 번들은 오프라인(외부 네트워크 요청 0)에서 렌더되고, PDF는 슬라이드 수와 동일한 페이지로 생성된다.
- AC11: met - 재생 모드가 풀스크린+키보드 넘김으로 동작하고, 발표자 보기에 노트와 다음 슬라이드가 표시된다.
- AC12: met - hook 스니펫을 설치하면 미소비 다이제스트가 있을 때 세션 시작 시 요약 텍스트가 주입된다 (스니펫 스크립트 단독 실행으로 검증 가능).
- AC13: met - 에이전트가 wait_for_prompt를 호출하고 대기 중일 때 웹 에디터에서 프롬프트를 입력하면, 도구가 해당 텍스트와 핀 선택 정보를 반환한다. 입력이 없으면 정의된 타임아웃 후 "no prompt" 응답으...
- AC14: met - 에이전트가 apply_ops로 변경을 만들면 해당 체크포인트의 diff 뷰에 변경 요소 목록이 나타나고, 캔버스에서 변경 요소가 하이라이트되며, 이전 상태 미리보기 토글이 동작한다. diff 계산 함수는 요소 ...

## Verification Evidence

- V1: pass - General: `pnpm build && pnpm typecheck && pnpm lint`
- V2: pass - General: `pnpm test:schema` (vitest - 검증기 유효/위반 픽스처)
- V3: pass - General: `pnpm test:history` (vitest - 이벤트 로그/undo 레인/체크포인트/다이제스트/diff 계산 단위 테스트)
- V4: pass - General: `pnpm test:mcp` (데크 서버+MCP 통합 테스트 - 블라스트 반경 거부, 선택/가이드 노출, 다이제스트 소비, wait_for_prompt 왕복/타임아웃)
- V5: pass - General: `pnpm dev`로 에디터 기동(기본 http://localhost:5173) 후 `pnpm test:e2e` (Playwright)
- V6: pass - General: `pnpm test:export` (export 번들 외부요청 0 검사, PDF 페이지 수 = 슬라이드 수, 이미지 로컬라이즈)
- V7: pass - General: `pnpm test:hook` (hook 스니펫 스크립트를 픽스처 다이제스트로 단독 실행)

## Artifact Evidence

- verification V1: command-log - .hoyeon/implement/agent-native-slides-editor/artifacts/logs/V1-2026-07-09T07-39-59-404Z.log
- verification V1: command-log - .hoyeon/implement/agent-native-slides-editor/artifacts/logs/V1-2026-07-09T07-41-39-946Z.log
- verification V1: command-log - .hoyeon/implement/agent-native-slides-editor/artifacts/logs/V1-2026-07-09T07-46-26-241Z.log
- verification V2: command-log - .hoyeon/implement/agent-native-slides-editor/artifacts/logs/V2-2026-07-09T07-40-08-877Z.log
- verification V3: command-log - .hoyeon/implement/agent-native-slides-editor/artifacts/logs/V3-2026-07-09T07-40-09-708Z.log
- verification V4: command-log - .hoyeon/implement/agent-native-slides-editor/artifacts/logs/V4-2026-07-09T07-40-18-017Z.log
- verification V5: command-log - .hoyeon/implement/agent-native-slides-editor/artifacts/logs/V5-2026-07-09T07-42-12-124Z.log
- verification V5: browser - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/playwright-report.html
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/editing-undo-lanes-Cmd-Z-r-ced67-e-reverts-agent-change-AC4--chromium.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/theme-play-diff-theme-swit-c0eb5-lors-embeds-show-badge-AC2--chromium.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/theme-play-diff-diff-view--82eb9-previews-before-state-AC14--chromium.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/theme-play-diff-play-mode--05f65-e-keyboard-navigation-AC11--chromium.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/screenshots/editor-first-look.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/screenshots/agent-deck-sl-title.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/screenshots/agent-deck-sl-loop.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/screenshots/agent-deck-sl-data.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/editing-arrow-keys-nudge-s-a69d5-and-by-10-with-shift-AC3-1--chromium.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/editing-broken-deck-render-1544f-lement-and-issue-badge-AC1--chromium.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/editing-click-selects-drag-d957f-ap-deck-json-updates-AC3-1--chromium.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/editing-double-click-edits-text-inline-AC3-2--chromium.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/editing-multi-select-via-s-18674-gn-and-distribute-AC3-3-10--chromium.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/editing-palette-adds-text--da92a-cates-Delete-removes-AC3-5--chromium.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/editing-resize-via-handle-updates-w-h-AC3-1--chromium.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/editing-slide-add-duplicate-delete-drag-reorder-AC3-7--chromium.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/editing-token-scoped-style-change-hex-escape-hatch-AC3-4--chromium.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/editing-z-order-bring-to-front-send-to-back-AC3-6--chromium.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/smoke-editor-shell-loads-chromium.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/theme-play-diff-guide-pane-c6649-t-guidelines-merges-AC8-UI--chromium.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/theme-play-diff-pin-note-f-74d95-queues-prompts-AC7-AC13-UI--chromium.png
- verification V5: screenshot - .hoyeon/implement/agent-native-slides-editor/artifacts/browser/theme-play-diff-presenter--3bfe4-ide-synced-navigation-AC11--chromium.png
- verification V5: command-log - .hoyeon/implement/agent-native-slides-editor/artifacts/logs/V5-2026-07-09T07-46-34-501Z.log
- verification V6: command-log - .hoyeon/implement/agent-native-slides-editor/artifacts/logs/V6-2026-07-09T07-40-28-398Z.log
- verification V6: file - .hoyeon/implement/agent-native-slides-editor/artifacts/export/bundle/index.html
- verification V6: file - .hoyeon/implement/agent-native-slides-editor/artifacts/export/agent-generated-deck.pdf
- verification V7: command-log - .hoyeon/implement/agent-native-slides-editor/artifacts/logs/V7-2026-07-09T07-40-29-446Z.log

## Requirements Fidelity Review

- Status: pass
- Report: .hoyeon/implement/agent-native-slides-editor/review/requirements-fidelity-review.md
- Summary: 의도/결정/구조 락/가드레일 전수 대조 PASS. V1~V7 Intent Checklist 전 항목 아티팩트 실증. 발견: 구간 핀 UI 미노출(minor), MCP 인프로세스 기동 수명(minor), D6 성능 봉투 미측정(후속 후보) — 모두 수용 수준

## Final Adversarial Review

- Status: pass
- Report: .hoyeon/implement/agent-native-slides-editor/review/final-review.md
- Summary: 독립 적대적 리뷰 PASS: 충실도 리뷰 sha 일치+신선, 93파일 워크트리 무드리프트, 35 아티팩트 전수 해시 검증, PDF 직접 파싱(6p=6슬라이드), AC5 소스 레벨 재검증, V5 편차는 PRD 허용 조항 확인. 발견 4건 전부 non-blocking(후속 후보)

## Final Receipt

```json
{
  "schema": "hoyeon.prd-implement.receipt.v1",
  "status": "complete",
  "summary": "agent-native-slides-editor v1 완료: TS 모노레포 6패키지(schema/design-sets/renderer/server+MCP/editor/cli). deck.json 씬그래프+검증기, 단일 렌더러(에디터=번들=PDF), 단일 데크 서버+단일 쓰기 큐, MCP 주경로 9도구+블라스트 반경 쓰기 시점 강제, 사람/에이전트 undo 레인 분리, 다이제스트, 디자인 셋 3종×4층+테마 전환, 편집 12종+diff 뷰+대기 모드, CLI init/serve/export, 에셋 로컬라이즈, 정적 번들(외부요청 0)+PDF, hook 스니펫+SKILL/README. V1~V7 전부 pass(66 자동 테스트+18 E2E), AC1~AC14 met, 충실도 리뷰+적대적 리뷰 pass. H1~H4 사람 게이트는 열림(샘플 덱 준비됨)",
  "verifiedAt": "2026-07-09T07:56:00.655Z",
  "reviewProfile": {
    "profile": "high-risk",
    "source": "auto",
    "reason": "risk keywords found in PRD structure, tasks, ACs, or verification"
  },
  "counts": {
    "executionOpen": 0,
    "tasksOpen": 0,
    "acOpen": 0,
    "verificationOpen": 0,
    "totalOpen": 0,
    "blocked": {
      "execution": 0,
      "tasks": 0,
      "acceptanceCriteria": 0,
      "verification": 0,
      "requiredVerification": 0
    },
    "requiredVerificationNotPassed": 0
  },
  "delivery": {
    "schema": "hoyeon.delivery.v1",
    "mode": "local",
    "branch": "prd/agent-native-slides-editor",
    "baseBranch": "master",
    "prTemplate": null,
    "ci": {
      "watch": false,
      "maxFixAttempts": 2
    },
    "staging": {
      "include": [],
      "exclude": []
    },
    "worktree": {
      "enabled": false,
      "path": "/Users/hoyeonlee/projects/presenation-king.worktrees/prd-agent-native-slides-editor",
      "root": "/Users/hoyeonlee/projects/presenation-king.worktrees",
      "link": [],
      "copy": [],
      "setup": [],
      "current": false,
      "skipped": false,
      "preparation": null
    },
    "configPath": null,
    "initializedAt": "2026-07-09T06:42:32.435Z"
  },
  "worktreeSnapshot": {
    "capturedAt": "2026-07-09T07:56:00.678Z",
    "headSha": null,
    "statusHash": "051f44c8",
    "entryCount": 93,
    "entries": [
      {
        "status": "??",
        "path": ".gitignore",
        "originalPath": null,
        "sha256": "cbc341979242cba1611756bc0717b61c46d92c990620c69c338758fb4b497cdb",
        "bytes": 101
      },
      {
        "status": "??",
        "path": ".hoyeon/intake/agent-native-slides-editor/prd-handoff.md",
        "originalPath": null,
        "sha256": "27de717479194fe8e1f96ebd2146ff6051be62cd3bd46e462ac8ae68a2798b64",
        "bytes": 10459
      },
      {
        "status": "??",
        "path": ".hoyeon/intake/agent-native-slides-editor/qa-log.md",
        "originalPath": null,
        "sha256": "cad8ccea685493e8e896f7ee8907140f9d2514f6a72810143779fc249e7f62c6",
        "bytes": 14254
      },
      {
        "status": "??",
        "path": ".hoyeon/prd/agent-native-slides-editor/prd.md",
        "originalPath": null,
        "sha256": "cb886a5217afeed8c15a60d866eaf80fa1d9d5b1479c2726a4516d05bcfcf969",
        "bytes": 25236
      },
      {
        "status": "??",
        "path": "agent/SKILL.md",
        "originalPath": null,
        "sha256": "e236928a6fb6358c637bea08850697793ff2776e12458f3e87d79594d5bd33c7",
        "bytes": 5177
      },
      {
        "status": "??",
        "path": "agent/test/hook.test.ts",
        "originalPath": null,
        "sha256": "7613eb7602272524eba544a4ab42498b06143bafa6885b9ce9400d820b03c725",
        "bytes": 2829
      },
      {
        "status": "??",
        "path": "e2e/.deck-run/deck.json",
        "originalPath": null,
        "sha256": "2066533ec394d7b7d160f62c48d928f3a93ec79a4ada4269ac280f007351256c",
        "bytes": 3370
      },
      {
        "status": "??",
        "path": "e2e/.deck-run/guide.md",
        "originalPath": null,
        "sha256": "d6ad8ae94de710104d4525d9d3cc29b615b91e7f8e2e6ee1ba23af9c38fbeaf4",
        "bytes": 44
      },
      {
        "status": "??",
        "path": "e2e/editing.spec.ts",
        "originalPath": null,
        "sha256": "648756962f0e3a72d2d0d9163d8ca87c84c051c744ecc6e6234f3032d23460b7",
        "bytes": 10733
      },
      {
        "status": "??",
        "path": "e2e/fixtures/deck.json",
        "originalPath": null,
        "sha256": "b8a2149bd4634a4ce427929d2ddd398701a13905ddb743980c458f25e05845da",
        "bytes": 2671
      },
      {
        "status": "??",
        "path": "e2e/helpers.ts",
        "originalPath": null,
        "sha256": "acec1cf8bcef8e619fca9e73e1a3ed87963aaa16e11b820277969b407355f851",
        "bytes": 3196
      },
      {
        "status": "??",
        "path": "e2e/prepare-deck.mjs",
        "originalPath": null,
        "sha256": "d04ffb5f805d91f0cb25d94af3011480e8fd4cfad93e8f702443467a2a943b96",
        "bytes": 518
      },
      {
        "status": "??",
        "path": "e2e/smoke.spec.ts",
        "originalPath": null,
        "sha256": "07083a26ec33dc998ae6b7b4e51ed967165820b839aa32581e26d20da853dc62",
        "bytes": 208
      },
      {
        "status": "??",
        "path": "e2e/theme-play-diff.spec.ts",
        "originalPath": null,
        "sha256": "ce468eb627eadbf08db3c64db841e2d2af0be2532fbac730b86f7c69cf7d236a",
        "bytes": 6838
      },
      {
        "status": "??",
        "path": "eslint.config.js",
        "originalPath": null,
        "sha256": "6921833925fe767ba1821b0509e645a33b02566af4147841d5d57f2955cfc789",
        "bytes": 793
      },
      {
        "status": "??",
        "path": "examples/agent-generated-deck/deck.json",
        "originalPath": null,
        "sha256": "01ed63cba995c17c0d5c2d7346a37d03f749c04f8419bedce76146a3cfdea8b9",
        "bytes": 8489
      },
      {
        "status": "??",
        "path": "examples/agent-generated-deck/guide.md",
        "originalPath": null,
        "sha256": "56bd1d69f33d6a29c80158ed86a3195ec595149690d9ce9be5c920aedc96d1e7",
        "bytes": 148
      },
      {
        "status": "??",
        "path": "examples/sample-deck/deck.json",
        "originalPath": null,
        "sha256": "9927aee5c3dc04990b18de4006638b3bc6c3939265eaf95295ac8a59ff5a6a4e",
        "bytes": 5111
      },
      {
        "status": "??",
        "path": "package.json",
        "originalPath": null,
        "sha256": "bed4bba2f3974b001e4a186e5584de48cadba734284655af39a139aa7eeb4537",
        "bytes": 893
      },
      {
        "status": "??",
        "path": "packages/cli/hooks/inject-digest.mjs",
        "originalPath": null,
        "sha256": "161a54b21bb9110e281ce007be734fde522ae8731ace886e51078b2878d9f53e",
        "bytes": 1459
      },
      {
        "status": "??",
        "path": "packages/cli/package.json",
        "originalPath": null,
        "sha256": "e0090f246e2f543436b3141ba368a40081762f8fe31fa83a18f40a68d91652c0",
        "bytes": 840
      },
      {
        "status": "??",
        "path": "packages/cli/src/bin.ts",
        "originalPath": null,
        "sha256": "62b21a53504d80a672445dcd9ef058af9087aefd2aad1b371c02d63489a40ad6",
        "bytes": 3465
      },
      {
        "status": "??",
        "path": "packages/cli/src/export.ts",
        "originalPath": null,
        "sha256": "2ccfdbcbc2d7e43a4bddec98493e8cf98cc0367f5bda74f0ccfcafaf0b3057cb",
        "bytes": 2844
      },
      {
        "status": "??",
        "path": "packages/cli/src/index.ts",
        "originalPath": null,
        "sha256": "f8ae33bffba91f1daf64187bb6fb00ed8a2cfb5553ab4c4bb4f57fa1fcabe0dc",
        "bytes": 216
      },
      {
        "status": "??",
        "path": "packages/cli/src/init.ts",
        "originalPath": null,
        "sha256": "d41a7694de346c3aba6047e6619694ece93fd8ccee235838bf2eb2679c202da2",
        "bytes": 2658
      },
      {
        "status": "??",
        "path": "packages/cli/src/sample-deck.ts",
        "originalPath": null,
        "sha256": "d8ca56dfdd27499f678847993f48187ed77e31e9c0bb96043afbf07e6b15116a",
        "bytes": 3038
      },
      {
        "status": "??",
        "path": "packages/cli/src/serve.ts",
        "originalPath": null,
        "sha256": "777a40d92e22285248f0d3f5a85819dd6340526996c897183d6bb33baaa4c322",
        "bytes": 2253
      },
      {
        "status": "??",
        "path": "packages/cli/test/export/export.test.ts",
        "originalPath": null,
        "sha256": "7b74785132f93cf7a1d67bd18b0ebc4816128758d138c792e84a4c1ee4b0d34e",
        "bytes": 5488
      },
      {
        "status": "??",
        "path": "packages/cli/tsconfig.json",
        "originalPath": null,
        "sha256": "de13c968b4221a080e618f284deec4a2a1375eecf825b3e39defb57e12b420e1",
        "bytes": 145
      },
      {
        "status": "??",
        "path": "packages/design-sets/package.json",
        "originalPath": null,
        "sha256": "ab6f41a3f1137d8b6eda31893e90dd8c919f056851bfdcff7df94151a552a410",
        "bytes": 424
      },
      {
        "status": "??",
        "path": "packages/design-sets/src/index.ts",
        "originalPath": null,
        "sha256": "5a8fbfddd4ea5d9cf682a93edac595ed5c369d3cfd019355f4d08fa1170aca24",
        "bytes": 115
      },
      {
        "status": "??",
        "path": "packages/design-sets/src/layouts.ts",
        "originalPath": null,
        "sha256": "0cf97e565df4a3c00db084724da57b407194f468dbec139132cc0c1dab8aa6f9",
        "bytes": 2804
      },
      {
        "status": "??",
        "path": "packages/design-sets/src/resolve.ts",
        "originalPath": null,
        "sha256": "3539758b1c0c66d26881870692294b3071939c34bc8205a4bfa11525788c70eb",
        "bytes": 2627
      },
      {
        "status": "??",
        "path": "packages/design-sets/src/sets.ts",
        "originalPath": null,
        "sha256": "5597f1df9012c4625a1315dd1ed6e5179d36a9c8b76658686f25a09e14d00e6f",
        "bytes": 9194
      },
      {
        "status": "??",
        "path": "packages/design-sets/src/types.ts",
        "originalPath": null,
        "sha256": "b59dbea45337238d57e53a0ae1991aca5dab0ee386b6030fdc91d60a3056d705",
        "bytes": 1766
      },
      {
        "status": "??",
        "path": "packages/design-sets/tsconfig.json",
        "originalPath": null,
        "sha256": "de13c968b4221a080e618f284deec4a2a1375eecf825b3e39defb57e12b420e1",
        "bytes": 145
      },
      {
        "status": "??",
        "path": "packages/editor/index.html",
        "originalPath": null,
        "sha256": "b09f23c87fe51467f102fc2d2d87a0dc61b46d0a0734d7b4e10862e3a3469071",
        "bytes": 304
      },
      {
        "status": "??",
        "path": "packages/editor/package.json",
        "originalPath": null,
        "sha256": "55d4c90d7a250596276c94a67273de6f7d9c8d2a054de45effb1123f089fa0bf",
        "bytes": 682
      },
      {
        "status": "??",
        "path": "packages/editor/src/api.ts",
        "originalPath": null,
        "sha256": "a90d88af2c1db809e5f64e0851d0bdc8410cbc7a5c729fedd21ae36dd4e16941",
        "bytes": 3682
      },
      {
        "status": "??",
        "path": "packages/editor/src/App.tsx",
        "originalPath": null,
        "sha256": "c4cad35288b74915172f0ec1fdc7eb46670ff28b8ef9a255f4da69371abf71ba",
        "bytes": 2385
      },
      {
        "status": "??",
        "path": "packages/editor/src/components/CanvasStage.tsx",
        "originalPath": null,
        "sha256": "2d4e42c9ace116d99821b786a6427a039b9216940b4b5fd38109f22d3a7aaf7d",
        "bytes": 20805
      },
      {
        "status": "??",
        "path": "packages/editor/src/components/Inspector.tsx",
        "originalPath": null,
        "sha256": "72f0c8477c0cbc828ffa6929709a40d99d0d19dadfba36a4e94b50e5bdc6879d",
        "bytes": 17275
      },
      {
        "status": "??",
        "path": "packages/editor/src/components/Panels.tsx",
        "originalPath": null,
        "sha256": "df73cf432a803bfcc50dfd7772262a5cd6ec654f10d5c90d886403a944b011e8",
        "bytes": 8066
      },
      {
        "status": "??",
        "path": "packages/editor/src/components/PlayMode.tsx",
        "originalPath": null,
        "sha256": "ec3500bfb5678df1363a4933f4121f9e5ed39f00ac5b1df48f261f4ee76e4c78",
        "bytes": 3446
      },
      {
        "status": "??",
        "path": "packages/editor/src/components/PresenterView.tsx",
        "originalPath": null,
        "sha256": "bdbbae28879efc8a2f0d935aa5789d7d55d1f64986e422f059642bf38abc3ef0",
        "bytes": 4474
      },
      {
        "status": "??",
        "path": "packages/editor/src/components/PromptBar.tsx",
        "originalPath": null,
        "sha256": "dd4503b5f13b8e42dbae137497d33342c6d17cde4ebcb96eb13839c6bd4efefe",
        "bytes": 5077
      },
      {
        "status": "??",
        "path": "packages/editor/src/components/SlideSidebar.tsx",
        "originalPath": null,
        "sha256": "18e4235bf7fe1161b6b15915e7bd8e00e934de45f2ebf7f7342cb352dbaebd34",
        "bytes": 4554
      },
      {
        "status": "??",
        "path": "packages/editor/src/components/Topbar.tsx",
        "originalPath": null,
        "sha256": "8b6f7f48943b8de4b47f7b5db54ca47dea7046001f7626e6eecf1b849e58706f",
        "bytes": 3352
      },
      {
        "status": "??",
        "path": "packages/editor/src/index.css",
        "originalPath": null,
        "sha256": "1b43f2b2e44e651adcb0d3ad635a01062fd8d39fc1d209bbccec6b8f4402c9bd",
        "bytes": 789
      },
      {
        "status": "??",
        "path": "packages/editor/src/main.tsx",
        "originalPath": null,
        "sha256": "8c9f8791b7df941efb1b1e10fdd916ca34d52ecc342f90e9c5bc742fc8628425",
        "bytes": 231
      },
      {
        "status": "??",
        "path": "packages/editor/src/snap.ts",
        "originalPath": null,
        "sha256": "6860d4291f659adfeb695de79f331c796e8172f953ff2bc53bb4b64d0751bb3a",
        "bytes": 2380
      },
      {
        "status": "??",
        "path": "packages/editor/src/state.tsx",
        "originalPath": null,
        "sha256": "a190b464395ef158baf91f4bbc7e69415347e37026cdd24e5e23aacdccb29f2c",
        "bytes": 5650
      },
      {
        "status": "??",
        "path": "packages/editor/tsconfig.json",
        "originalPath": null,
        "sha256": "2ad97996df1e6cef040ef753426ba8768f252a08b142a2a1b8272f3b22e3b16e",
        "bytes": 314
      },
      {
        "status": "??",
        "path": "packages/editor/vite.config.ts",
        "originalPath": null,
        "sha256": "54ddfc586ac838ce6afcd3ccac1670b8db546d993c5a37181b24db352fcbe7be",
        "bytes": 882
      },
      {
        "status": "??",
        "path": "packages/renderer/package.json",
        "originalPath": null,
        "sha256": "e1805f67e318a9153d3a50c6db82273406dcb52d8fa3f819f8d6d7c8ad616650",
        "bytes": 474
      },
      {
        "status": "??",
        "path": "packages/renderer/src/document.ts",
        "originalPath": null,
        "sha256": "13bd95327b7f4691760d7397c28c1e35596df6e7641beb0a0180f8ed0e87c8c4",
        "bytes": 4160
      },
      {
        "status": "??",
        "path": "packages/renderer/src/index.ts",
        "originalPath": null,
        "sha256": "ed0b6c4fcf0fdbb9f65ccd1f6dd57e98529a2ec5d275f729027c75b58ed80d59",
        "bytes": 60
      },
      {
        "status": "??",
        "path": "packages/renderer/src/render.ts",
        "originalPath": null,
        "sha256": "1ee5e66d36afafd2fb4de5b9fba6cead1db9808df12bcd65702a972e31e5303e",
        "bytes": 6724
      },
      {
        "status": "??",
        "path": "packages/renderer/tsconfig.json",
        "originalPath": null,
        "sha256": "72ffb922c6b19982bc079eb06ed09a37f44747e515ad15862599a4d2403bc776",
        "bytes": 215
      },
      {
        "status": "??",
        "path": "packages/schema/package.json",
        "originalPath": null,
        "sha256": "4674fea64459e1066432c215092de49e3ebe86249276e1ca2abb25c1d0c18aea",
        "bytes": 393
      },
      {
        "status": "??",
        "path": "packages/schema/src/diff.ts",
        "originalPath": null,
        "sha256": "e8d7b0260d05f32cac96a85d11b90dbd8093d379c528972713529c5b73fb6649",
        "bytes": 6555
      },
      {
        "status": "??",
        "path": "packages/schema/src/history.ts",
        "originalPath": null,
        "sha256": "52c7644c6d507c1578a696ce8ba2dd9c699d444297d8be237039f53d82f956d9",
        "bytes": 11923
      },
      {
        "status": "??",
        "path": "packages/schema/src/ids.ts",
        "originalPath": null,
        "sha256": "2a9f9b23c24b14d740c2489ceff092bb1476c6fbfa0e4f592a2b407b1745f103",
        "bytes": 570
      },
      {
        "status": "??",
        "path": "packages/schema/src/index.ts",
        "originalPath": null,
        "sha256": "e0b0299918f58a2eb16612ddf3c1d8efc24428f99c014eac04fa1f1273e6f043",
        "bytes": 168
      },
      {
        "status": "??",
        "path": "packages/schema/src/ops.ts",
        "originalPath": null,
        "sha256": "ee61479dd3d0bbdaddc6446ba8ab5a7d17ee933ad8bd7f547fdac6f006de6e0a",
        "bytes": 11565
      },
      {
        "status": "??",
        "path": "packages/schema/src/types.ts",
        "originalPath": null,
        "sha256": "83bab2c529940253b798cc05e334729a4e053f6afaed9b30f80c8d7fd5d37032",
        "bytes": 3109
      },
      {
        "status": "??",
        "path": "packages/schema/src/validate.ts",
        "originalPath": null,
        "sha256": "d18736991043ecc815d341df0401f6c967adac37aac39eaebc23819bf6425905",
        "bytes": 12062
      },
      {
        "status": "??",
        "path": "packages/schema/test/fixtures.ts",
        "originalPath": null,
        "sha256": "0ed990c7281edd721332ada3937ea743565d06f6101e64164a0a8d303591aef8",
        "bytes": 1583
      },
      {
        "status": "??",
        "path": "packages/schema/test/history/history.test.ts",
        "originalPath": null,
        "sha256": "7ceb8957eff7bb90a4d6d9692cdb05d73b85c6d6939b9c92007cb2f414ebd4de",
        "bytes": 8428
      },
      {
        "status": "??",
        "path": "packages/schema/test/schema/smoke.test.ts",
        "originalPath": null,
        "sha256": "fc140cba2da16e6434f9ae859a01474a9d1f45a690d58db07dbef0eb6dde4b3d",
        "bytes": 220
      },
      {
        "status": "??",
        "path": "packages/schema/test/schema/validator.test.ts",
        "originalPath": null,
        "sha256": "8fae029848c84cbf3c0817436c94b683f8c1a56b73c3723356470e629afe02ca",
        "bytes": 4778
      },
      {
        "status": "??",
        "path": "packages/schema/tsconfig.json",
        "originalPath": null,
        "sha256": "1a9f0873fec04475a675b9b11b9402a9eca94c930c65a199019538b9f521b861",
        "bytes": 137
      },
      {
        "status": "??",
        "path": "packages/server/package.json",
        "originalPath": null,
        "sha256": "0f51567fadfa976a0439e9522450ee7f211ea3e9c0babb9e45b2ffe9a157be20",
        "bytes": 797
      },
      {
        "status": "??",
        "path": "packages/server/src/assets.ts",
        "originalPath": null,
        "sha256": "93e026105613e4b93b5e08da4edc0277fe4129819e678e4a69469e65a91bcbac",
        "bytes": 2995
      },
      {
        "status": "??",
        "path": "packages/server/src/deck-server-bin.ts",
        "originalPath": null,
        "sha256": "9c511c894cfe7e709427803477c017828a007a0aa139f72712514937919b0c0e",
        "bytes": 982
      },
      {
        "status": "??",
        "path": "packages/server/src/deck-store.ts",
        "originalPath": null,
        "sha256": "b261b8252a6c2c8db71c2b7218a2c3ca1e774ef1596ed4a1cfd5fd14fb336059",
        "bytes": 12760
      },
      {
        "status": "??",
        "path": "packages/server/src/guidelines.ts",
        "originalPath": null,
        "sha256": "9545665c96ba233d71a1da434e0ed578f0c2aad7cc2fd6a4145c252dac1e475a",
        "bytes": 2091
      },
      {
        "status": "??",
        "path": "packages/server/src/http.ts",
        "originalPath": null,
        "sha256": "c0378fe6871cc502611815f934d9d2d4692c872bb28a4b2441fedf36adb4d057",
        "bytes": 9346
      },
      {
        "status": "??",
        "path": "packages/server/src/index.ts",
        "originalPath": null,
        "sha256": "06894d14f6ead5e32f88cc66b4ab422fe94f659439ee00035af1e928e593a049",
        "bytes": 210
      },
      {
        "status": "??",
        "path": "packages/server/src/mcp-bin.ts",
        "originalPath": null,
        "sha256": "bc1b765bfa6063f845279f5153d63cb205280f61ba0bdb0dccbf29f4aefe61de",
        "bytes": 1300
      },
      {
        "status": "??",
        "path": "packages/server/src/mcp.ts",
        "originalPath": null,
        "sha256": "affc1ae27329f01b41e3a5cbf91fa1d514df6594bd8659604fae9cdf74420bd5",
        "bytes": 6066
      },
      {
        "status": "??",
        "path": "packages/server/src/screenshot.ts",
        "originalPath": null,
        "sha256": "84c062d635e2cb946a2f39f2da20b80d9cc572541b781006ceb35d5c8eca1544",
        "bytes": 1614
      },
      {
        "status": "??",
        "path": "packages/server/src/server.ts",
        "originalPath": null,
        "sha256": "8bc32a55299c9c02d5458bb46d74381a5ea88cadc0e12874ba0bf5ab95929b29",
        "bytes": 3532
      },
      {
        "status": "??",
        "path": "packages/server/test/mcp/mcp.test.ts",
        "originalPath": null,
        "sha256": "558b39e390354fc81c725ee6bff75389a48bcaea56d57bff748437321f2e5c31",
        "bytes": 11083
      },
      {
        "status": "??",
        "path": "packages/server/tsconfig.json",
        "originalPath": null,
        "sha256": "51d4751aafc1547a477247217ac8ed8a8facf9650a82b27f13847814af2358e9",
        "bytes": 193
      },
      {
        "status": "??",
        "path": "playwright.config.ts",
        "originalPath": null,
        "sha256": "0dab7d7224f40b51f21a0f6164b5382860612bdf0142d9d49659e0cf4946af32",
        "bytes": 655
      },
      {
        "status": "??",
        "path": "pnpm-lock.yaml",
        "originalPath": null,
        "sha256": "69c08aa61101331de896445ebd2d82c81f131cee9b48689f55c26dbc96c2fad7",
        "bytes": 123651
      },
      {
        "status": "??",
        "path": "pnpm-workspace.yaml",
        "originalPath": null,
        "sha256": "2a4b22e2df4a6f3fb3c355deea68a29820627a9379f0dd781a1409eeba90b40d",
        "bytes": 125
      },
      {
        "status": "??",
        "path": "README.md",
        "originalPath": null,
        "sha256": "504e417b52bd321a3dda081a6b0b2f6ec481723f1fd47fb63c3342c93a98a584",
        "bytes": 5454
      },
      {
        "status": "??",
        "path": "scripts/dev.ts",
        "originalPath": null,
        "sha256": "8a854790c660cf48b7c56277f7bb9e2d14e4f5e414ddccf5275493b656426147",
        "bytes": 1795
      },
      {
        "status": "??",
        "path": "scripts/make-verification-deck.mjs",
        "originalPath": null,
        "sha256": "236487ef9f1fb064e78f4a488ad68284bf31bb48427f3ddca20bf69f562d6aa9",
        "bytes": 7243
      },
      {
        "status": "??",
        "path": "tsconfig.base.json",
        "originalPath": null,
        "sha256": "dbd6b9a729974cd9194e3b70053e4b8296025ee9ed4ca76df491efbae32dc332",
        "bytes": 411
      },
      {
        "status": "??",
        "path": "vitest.config.ts",
        "originalPath": null,
        "sha256": "048ff81251cda197cdbc7c1689eb28fa05f2397e7b0483f68ba0f4811f59e156",
        "bytes": 686
      }
    ]
  },
  "executionPlan": {
    "status": "ready",
    "nodeCount": 14,
    "openNodeCount": 0,
    "blockingGapCount": 0,
    "warningCount": 6,
    "generatedAt": "2026-07-09T06:42:49.302Z"
  },
  "taskGraph": {
    "status": "complete",
    "nodeCount": 54,
    "edgeCount": 222,
    "openNodeCount": 0,
    "blockingGapCount": 0,
    "generatedAt": "2026-07-09T07:56:00.680Z"
  },
  "artifactCount": 35,
  "requirementsFidelityReview": {
    "status": "pass",
    "summary": "의도/결정/구조 락/가드레일 전수 대조 PASS. V1~V7 Intent Checklist 전 항목 아티팩트 실증. 발견: 구간 핀 UI 미노출(minor), MCP 인프로세스 기동 수명(minor), D6 성능 봉투 미측정(후속 후보) — 모두 수용 수준",
    "reportPath": ".hoyeon/implement/agent-native-slides-editor/review/requirements-fidelity-review.md",
    "reportBytes": 11208,
    "reportSha256": "699a2f83b2178dba54c1d683e67e4d5ce98f05b8ad56ae0fe1152a49ca640386",
    "worktreeSnapshot": {
      "capturedAt": "2026-07-09T07:49:43.940Z",
      "headSha": null,
      "statusHash": "051f44c8",
      "entryCount": 93,
      "entries": [
        {
          "status": "??",
          "path": ".gitignore",
          "originalPath": null,
          "sha256": "cbc341979242cba1611756bc0717b61c46d92c990620c69c338758fb4b497cdb",
          "bytes": 101
        },
        {
          "status": "??",
          "path": ".hoyeon/intake/agent-native-slides-editor/prd-handoff.md",
          "originalPath": null,
          "sha256": "27de717479194fe8e1f96ebd2146ff6051be62cd3bd46e462ac8ae68a2798b64",
          "bytes": 10459
        },
        {
          "status": "??",
          "path": ".hoyeon/intake/agent-native-slides-editor/qa-log.md",
          "originalPath": null,
          "sha256": "cad8ccea685493e8e896f7ee8907140f9d2514f6a72810143779fc249e7f62c6",
          "bytes": 14254
        },
        {
          "status": "??",
          "path": ".hoyeon/prd/agent-native-slides-editor/prd.md",
          "originalPath": null,
          "sha256": "cb886a5217afeed8c15a60d866eaf80fa1d9d5b1479c2726a4516d05bcfcf969",
          "bytes": 25236
        },
        {
          "status": "??",
          "path": "agent/SKILL.md",
          "originalPath": null,
          "sha256": "e236928a6fb6358c637bea08850697793ff2776e12458f3e87d79594d5bd33c7",
          "bytes": 5177
        },
        {
          "status": "??",
          "path": "agent/test/hook.test.ts",
          "originalPath": null,
          "sha256": "7613eb7602272524eba544a4ab42498b06143bafa6885b9ce9400d820b03c725",
          "bytes": 2829
        },
        {
          "status": "??",
          "path": "e2e/.deck-run/deck.json",
          "originalPath": null,
          "sha256": "2066533ec394d7b7d160f62c48d928f3a93ec79a4ada4269ac280f007351256c",
          "bytes": 3370
        },
        {
          "status": "??",
          "path": "e2e/.deck-run/guide.md",
          "originalPath": null,
          "sha256": "d6ad8ae94de710104d4525d9d3cc29b615b91e7f8e2e6ee1ba23af9c38fbeaf4",
          "bytes": 44
        },
        {
          "status": "??",
          "path": "e2e/editing.spec.ts",
          "originalPath": null,
          "sha256": "648756962f0e3a72d2d0d9163d8ca87c84c051c744ecc6e6234f3032d23460b7",
          "bytes": 10733
        },
        {
          "status": "??",
          "path": "e2e/fixtures/deck.json",
          "originalPath": null,
          "sha256": "b8a2149bd4634a4ce427929d2ddd398701a13905ddb743980c458f25e05845da",
          "bytes": 2671
        },
        {
          "status": "??",
          "path": "e2e/helpers.ts",
          "originalPath": null,
          "sha256": "acec1cf8bcef8e619fca9e73e1a3ed87963aaa16e11b820277969b407355f851",
          "bytes": 3196
        },
        {
          "status": "??",
          "path": "e2e/prepare-deck.mjs",
          "originalPath": null,
          "sha256": "d04ffb5f805d91f0cb25d94af3011480e8fd4cfad93e8f702443467a2a943b96",
          "bytes": 518
        },
        {
          "status": "??",
          "path": "e2e/smoke.spec.ts",
          "originalPath": null,
          "sha256": "07083a26ec33dc998ae6b7b4e51ed967165820b839aa32581e26d20da853dc62",
          "bytes": 208
        },
        {
          "status": "??",
          "path": "e2e/theme-play-diff.spec.ts",
          "originalPath": null,
          "sha256": "ce468eb627eadbf08db3c64db841e2d2af0be2532fbac730b86f7c69cf7d236a",
          "bytes": 6838
        },
        {
          "status": "??",
          "path": "eslint.config.js",
          "originalPath": null,
          "sha256": "6921833925fe767ba1821b0509e645a33b02566af4147841d5d57f2955cfc789",
          "bytes": 793
        },
        {
          "status": "??",
          "path": "examples/agent-generated-deck/deck.json",
          "originalPath": null,
          "sha256": "01ed63cba995c17c0d5c2d7346a37d03f749c04f8419bedce76146a3cfdea8b9",
          "bytes": 8489
        },
        {
          "status": "??",
          "path": "examples/agent-generated-deck/guide.md",
          "originalPath": null,
          "sha256": "56bd1d69f33d6a29c80158ed86a3195ec595149690d9ce9be5c920aedc96d1e7",
          "bytes": 148
        },
        {
          "status": "??",
          "path": "examples/sample-deck/deck.json",
          "originalPath": null,
          "sha256": "9927aee5c3dc04990b18de4006638b3bc6c3939265eaf95295ac8a59ff5a6a4e",
          "bytes": 5111
        },
        {
          "status": "??",
          "path": "package.json",
          "originalPath": null,
          "sha256": "bed4bba2f3974b001e4a186e5584de48cadba734284655af39a139aa7eeb4537",
          "bytes": 893
        },
        {
          "status": "??",
          "path": "packages/cli/hooks/inject-digest.mjs",
          "originalPath": null,
          "sha256": "161a54b21bb9110e281ce007be734fde522ae8731ace886e51078b2878d9f53e",
          "bytes": 1459
        },
        {
          "status": "??",
          "path": "packages/cli/package.json",
          "originalPath": null,
          "sha256": "e0090f246e2f543436b3141ba368a40081762f8fe31fa83a18f40a68d91652c0",
          "bytes": 840
        },
        {
          "status": "??",
          "path": "packages/cli/src/bin.ts",
          "originalPath": null,
          "sha256": "62b21a53504d80a672445dcd9ef058af9087aefd2aad1b371c02d63489a40ad6",
          "bytes": 3465
        },
        {
          "status": "??",
          "path": "packages/cli/src/export.ts",
          "originalPath": null,
          "sha256": "2ccfdbcbc2d7e43a4bddec98493e8cf98cc0367f5bda74f0ccfcafaf0b3057cb",
          "bytes": 2844
        },
        {
          "status": "??",
          "path": "packages/cli/src/index.ts",
          "originalPath": null,
          "sha256": "f8ae33bffba91f1daf64187bb6fb00ed8a2cfb5553ab4c4bb4f57fa1fcabe0dc",
          "bytes": 216
        },
        {
          "status": "??",
          "path": "packages/cli/src/init.ts",
          "originalPath": null,
          "sha256": "d41a7694de346c3aba6047e6619694ece93fd8ccee235838bf2eb2679c202da2",
          "bytes": 2658
        },
        {
          "status": "??",
          "path": "packages/cli/src/sample-deck.ts",
          "originalPath": null,
          "sha256": "d8ca56dfdd27499f678847993f48187ed77e31e9c0bb96043afbf07e6b15116a",
          "bytes": 3038
        },
        {
          "status": "??",
          "path": "packages/cli/src/serve.ts",
          "originalPath": null,
          "sha256": "777a40d92e22285248f0d3f5a85819dd6340526996c897183d6bb33baaa4c322",
          "bytes": 2253
        },
        {
          "status": "??",
          "path": "packages/cli/test/export/export.test.ts",
          "originalPath": null,
          "sha256": "7b74785132f93cf7a1d67bd18b0ebc4816128758d138c792e84a4c1ee4b0d34e",
          "bytes": 5488
        },
        {
          "status": "??",
          "path": "packages/cli/tsconfig.json",
          "originalPath": null,
          "sha256": "de13c968b4221a080e618f284deec4a2a1375eecf825b3e39defb57e12b420e1",
          "bytes": 145
        },
        {
          "status": "??",
          "path": "packages/design-sets/package.json",
          "originalPath": null,
          "sha256": "ab6f41a3f1137d8b6eda31893e90dd8c919f056851bfdcff7df94151a552a410",
          "bytes": 424
        },
        {
          "status": "??",
          "path": "packages/design-sets/src/index.ts",
          "originalPath": null,
          "sha256": "5a8fbfddd4ea5d9cf682a93edac595ed5c369d3cfd019355f4d08fa1170aca24",
          "bytes": 115
        },
        {
          "status": "??",
          "path": "packages/design-sets/src/layouts.ts",
          "originalPath": null,
          "sha256": "0cf97e565df4a3c00db084724da57b407194f468dbec139132cc0c1dab8aa6f9",
          "bytes": 2804
        },
        {
          "status": "??",
          "path": "packages/design-sets/src/resolve.ts",
          "originalPath": null,
          "sha256": "3539758b1c0c66d26881870692294b3071939c34bc8205a4bfa11525788c70eb",
          "bytes": 2627
        },
        {
          "status": "??",
          "path": "packages/design-sets/src/sets.ts",
          "originalPath": null,
          "sha256": "5597f1df9012c4625a1315dd1ed6e5179d36a9c8b76658686f25a09e14d00e6f",
          "bytes": 9194
        },
        {
          "status": "??",
          "path": "packages/design-sets/src/types.ts",
          "originalPath": null,
          "sha256": "b59dbea45337238d57e53a0ae1991aca5dab0ee386b6030fdc91d60a3056d705",
          "bytes": 1766
        },
        {
          "status": "??",
          "path": "packages/design-sets/tsconfig.json",
          "originalPath": null,
          "sha256": "de13c968b4221a080e618f284deec4a2a1375eecf825b3e39defb57e12b420e1",
          "bytes": 145
        },
        {
          "status": "??",
          "path": "packages/editor/index.html",
          "originalPath": null,
          "sha256": "b09f23c87fe51467f102fc2d2d87a0dc61b46d0a0734d7b4e10862e3a3469071",
          "bytes": 304
        },
        {
          "status": "??",
          "path": "packages/editor/package.json",
          "originalPath": null,
          "sha256": "55d4c90d7a250596276c94a67273de6f7d9c8d2a054de45effb1123f089fa0bf",
          "bytes": 682
        },
        {
          "status": "??",
          "path": "packages/editor/src/api.ts",
          "originalPath": null,
          "sha256": "a90d88af2c1db809e5f64e0851d0bdc8410cbc7a5c729fedd21ae36dd4e16941",
          "bytes": 3682
        },
        {
          "status": "??",
          "path": "packages/editor/src/App.tsx",
          "originalPath": null,
          "sha256": "c4cad35288b74915172f0ec1fdc7eb46670ff28b8ef9a255f4da69371abf71ba",
          "bytes": 2385
        },
        {
          "status": "??",
          "path": "packages/editor/src/components/CanvasStage.tsx",
          "originalPath": null,
          "sha256": "2d4e42c9ace116d99821b786a6427a039b9216940b4b5fd38109f22d3a7aaf7d",
          "bytes": 20805
        },
        {
          "status": "??",
          "path": "packages/editor/src/components/Inspector.tsx",
          "originalPath": null,
          "sha256": "72f0c8477c0cbc828ffa6929709a40d99d0d19dadfba36a4e94b50e5bdc6879d",
          "bytes": 17275
        },
        {
          "status": "??",
          "path": "packages/editor/src/components/Panels.tsx",
          "originalPath": null,
          "sha256": "df73cf432a803bfcc50dfd7772262a5cd6ec654f10d5c90d886403a944b011e8",
          "bytes": 8066
        },
        {
          "status": "??",
          "path": "packages/editor/src/components/PlayMode.tsx",
          "originalPath": null,
          "sha256": "ec3500bfb5678df1363a4933f4121f9e5ed39f00ac5b1df48f261f4ee76e4c78",
          "bytes": 3446
        },
        {
          "status": "??",
          "path": "packages/editor/src/components/PresenterView.tsx",
          "originalPath": null,
          "sha256": "bdbbae28879efc8a2f0d935aa5789d7d55d1f64986e422f059642bf38abc3ef0",
          "bytes": 4474
        },
        {
          "status": "??",
          "path": "packages/editor/src/components/PromptBar.tsx",
          "originalPath": null,
          "sha256": "dd4503b5f13b8e42dbae137497d33342c6d17cde4ebcb96eb13839c6bd4efefe",
          "bytes": 5077
        },
        {
          "status": "??",
          "path": "packages/editor/src/components/SlideSidebar.tsx",
          "originalPath": null,
          "sha256": "18e4235bf7fe1161b6b15915e7bd8e00e934de45f2ebf7f7342cb352dbaebd34",
          "bytes": 4554
        },
        {
          "status": "??",
          "path": "packages/editor/src/components/Topbar.tsx",
          "originalPath": null,
          "sha256": "8b6f7f48943b8de4b47f7b5db54ca47dea7046001f7626e6eecf1b849e58706f",
          "bytes": 3352
        },
        {
          "status": "??",
          "path": "packages/editor/src/index.css",
          "originalPath": null,
          "sha256": "1b43f2b2e44e651adcb0d3ad635a01062fd8d39fc1d209bbccec6b8f4402c9bd",
          "bytes": 789
        },
        {
          "status": "??",
          "path": "packages/editor/src/main.tsx",
          "originalPath": null,
          "sha256": "8c9f8791b7df941efb1b1e10fdd916ca34d52ecc342f90e9c5bc742fc8628425",
          "bytes": 231
        },
        {
          "status": "??",
          "path": "packages/editor/src/snap.ts",
          "originalPath": null,
          "sha256": "6860d4291f659adfeb695de79f331c796e8172f953ff2bc53bb4b64d0751bb3a",
          "bytes": 2380
        },
        {
          "status": "??",
          "path": "packages/editor/src/state.tsx",
          "originalPath": null,
          "sha256": "a190b464395ef158baf91f4bbc7e69415347e37026cdd24e5e23aacdccb29f2c",
          "bytes": 5650
        },
        {
          "status": "??",
          "path": "packages/editor/tsconfig.json",
          "originalPath": null,
          "sha256": "2ad97996df1e6cef040ef753426ba8768f252a08b142a2a1b8272f3b22e3b16e",
          "bytes": 314
        },
        {
          "status": "??",
          "path": "packages/editor/vite.config.ts",
          "originalPath": null,
          "sha256": "54ddfc586ac838ce6afcd3ccac1670b8db546d993c5a37181b24db352fcbe7be",
          "bytes": 882
        },
        {
          "status": "??",
          "path": "packages/renderer/package.json",
          "originalPath": null,
          "sha256": "e1805f67e318a9153d3a50c6db82273406dcb52d8fa3f819f8d6d7c8ad616650",
          "bytes": 474
        },
        {
          "status": "??",
          "path": "packages/renderer/src/document.ts",
          "originalPath": null,
          "sha256": "13bd95327b7f4691760d7397c28c1e35596df6e7641beb0a0180f8ed0e87c8c4",
          "bytes": 4160
        },
        {
          "status": "??",
          "path": "packages/renderer/src/index.ts",
          "originalPath": null,
          "sha256": "ed0b6c4fcf0fdbb9f65ccd1f6dd57e98529a2ec5d275f729027c75b58ed80d59",
          "bytes": 60
        },
        {
          "status": "??",
          "path": "packages/renderer/src/render.ts",
          "originalPath": null,
          "sha256": "1ee5e66d36afafd2fb4de5b9fba6cead1db9808df12bcd65702a972e31e5303e",
          "bytes": 6724
        },
        {
          "status": "??",
          "path": "packages/renderer/tsconfig.json",
          "originalPath": null,
          "sha256": "72ffb922c6b19982bc079eb06ed09a37f44747e515ad15862599a4d2403bc776",
          "bytes": 215
        },
        {
          "status": "??",
          "path": "packages/schema/package.json",
          "originalPath": null,
          "sha256": "4674fea64459e1066432c215092de49e3ebe86249276e1ca2abb25c1d0c18aea",
          "bytes": 393
        },
        {
          "status": "??",
          "path": "packages/schema/src/diff.ts",
          "originalPath": null,
          "sha256": "e8d7b0260d05f32cac96a85d11b90dbd8093d379c528972713529c5b73fb6649",
          "bytes": 6555
        },
        {
          "status": "??",
          "path": "packages/schema/src/history.ts",
          "originalPath": null,
          "sha256": "52c7644c6d507c1578a696ce8ba2dd9c699d444297d8be237039f53d82f956d9",
          "bytes": 11923
        },
        {
          "status": "??",
          "path": "packages/schema/src/ids.ts",
          "originalPath": null,
          "sha256": "2a9f9b23c24b14d740c2489ceff092bb1476c6fbfa0e4f592a2b407b1745f103",
          "bytes": 570
        },
        {
          "status": "??",
          "path": "packages/schema/src/index.ts",
          "originalPath": null,
          "sha256": "e0b0299918f58a2eb16612ddf3c1d8efc24428f99c014eac04fa1f1273e6f043",
          "bytes": 168
        },
        {
          "status": "??",
          "path": "packages/schema/src/ops.ts",
          "originalPath": null,
          "sha256": "ee61479dd3d0bbdaddc6446ba8ab5a7d17ee933ad8bd7f547fdac6f006de6e0a",
          "bytes": 11565
        },
        {
          "status": "??",
          "path": "packages/schema/src/types.ts",
          "originalPath": null,
          "sha256": "83bab2c529940253b798cc05e334729a4e053f6afaed9b30f80c8d7fd5d37032",
          "bytes": 3109
        },
        {
          "status": "??",
          "path": "packages/schema/src/validate.ts",
          "originalPath": null,
          "sha256": "d18736991043ecc815d341df0401f6c967adac37aac39eaebc23819bf6425905",
          "bytes": 12062
        },
        {
          "status": "??",
          "path": "packages/schema/test/fixtures.ts",
          "originalPath": null,
          "sha256": "0ed990c7281edd721332ada3937ea743565d06f6101e64164a0a8d303591aef8",
          "bytes": 1583
        },
        {
          "status": "??",
          "path": "packages/schema/test/history/history.test.ts",
          "originalPath": null,
          "sha256": "7ceb8957eff7bb90a4d6d9692cdb05d73b85c6d6939b9c92007cb2f414ebd4de",
          "bytes": 8428
        },
        {
          "status": "??",
          "path": "packages/schema/test/schema/smoke.test.ts",
          "originalPath": null,
          "sha256": "fc140cba2da16e6434f9ae859a01474a9d1f45a690d58db07dbef0eb6dde4b3d",
          "bytes": 220
        },
        {
          "status": "??",
          "path": "packages/schema/test/schema/validator.test.ts",
          "originalPath": null,
          "sha256": "8fae029848c84cbf3c0817436c94b683f8c1a56b73c3723356470e629afe02ca",
          "bytes": 4778
        },
        {
          "status": "??",
          "path": "packages/schema/tsconfig.json",
          "originalPath": null,
          "sha256": "1a9f0873fec04475a675b9b11b9402a9eca94c930c65a199019538b9f521b861",
          "bytes": 137
        },
        {
          "status": "??",
          "path": "packages/server/package.json",
          "originalPath": null,
          "sha256": "0f51567fadfa976a0439e9522450ee7f211ea3e9c0babb9e45b2ffe9a157be20",
          "bytes": 797
        },
        {
          "status": "??",
          "path": "packages/server/src/assets.ts",
          "originalPath": null,
          "sha256": "93e026105613e4b93b5e08da4edc0277fe4129819e678e4a69469e65a91bcbac",
          "bytes": 2995
        },
        {
          "status": "??",
          "path": "packages/server/src/deck-server-bin.ts",
          "originalPath": null,
          "sha256": "9c511c894cfe7e709427803477c017828a007a0aa139f72712514937919b0c0e",
          "bytes": 982
        },
        {
          "status": "??",
          "path": "packages/server/src/deck-store.ts",
          "originalPath": null,
          "sha256": "b261b8252a6c2c8db71c2b7218a2c3ca1e774ef1596ed4a1cfd5fd14fb336059",
          "bytes": 12760
        },
        {
          "status": "??",
          "path": "packages/server/src/guidelines.ts",
          "originalPath": null,
          "sha256": "9545665c96ba233d71a1da434e0ed578f0c2aad7cc2fd6a4145c252dac1e475a",
          "bytes": 2091
        },
        {
          "status": "??",
          "path": "packages/server/src/http.ts",
          "originalPath": null,
          "sha256": "c0378fe6871cc502611815f934d9d2d4692c872bb28a4b2441fedf36adb4d057",
          "bytes": 9346
        },
        {
          "status": "??",
          "path": "packages/server/src/index.ts",
          "originalPath": null,
          "sha256": "06894d14f6ead5e32f88cc66b4ab422fe94f659439ee00035af1e928e593a049",
          "bytes": 210
        },
        {
          "status": "??",
          "path": "packages/server/src/mcp-bin.ts",
          "originalPath": null,
          "sha256": "bc1b765bfa6063f845279f5153d63cb205280f61ba0bdb0dccbf29f4aefe61de",
          "bytes": 1300
        },
        {
          "status": "??",
          "path": "packages/server/src/mcp.ts",
          "originalPath": null,
          "sha256": "affc1ae27329f01b41e3a5cbf91fa1d514df6594bd8659604fae9cdf74420bd5",
          "bytes": 6066
        },
        {
          "status": "??",
          "path": "packages/server/src/screenshot.ts",
          "originalPath": null,
          "sha256": "84c062d635e2cb946a2f39f2da20b80d9cc572541b781006ceb35d5c8eca1544",
          "bytes": 1614
        },
        {
          "status": "??",
          "path": "packages/server/src/server.ts",
          "originalPath": null,
          "sha256": "8bc32a55299c9c02d5458bb46d74381a5ea88cadc0e12874ba0bf5ab95929b29",
          "bytes": 3532
        },
        {
          "status": "??",
          "path": "packages/server/test/mcp/mcp.test.ts",
          "originalPath": null,
          "sha256": "558b39e390354fc81c725ee6bff75389a48bcaea56d57bff748437321f2e5c31",
          "bytes": 11083
        },
        {
          "status": "??",
          "path": "packages/server/tsconfig.json",
          "originalPath": null,
          "sha256": "51d4751aafc1547a477247217ac8ed8a8facf9650a82b27f13847814af2358e9",
          "bytes": 193
        },
        {
          "status": "??",
          "path": "playwright.config.ts",
          "originalPath": null,
          "sha256": "0dab7d7224f40b51f21a0f6164b5382860612bdf0142d9d49659e0cf4946af32",
          "bytes": 655
        },
        {
          "status": "??",
          "path": "pnpm-lock.yaml",
          "originalPath": null,
          "sha256": "69c08aa61101331de896445ebd2d82c81f131cee9b48689f55c26dbc96c2fad7",
          "bytes": 123651
        },
        {
          "status": "??",
          "path": "pnpm-workspace.yaml",
          "originalPath": null,
          "sha256": "2a4b22e2df4a6f3fb3c355deea68a29820627a9379f0dd781a1409eeba90b40d",
          "bytes": 125
        },
        {
          "status": "??",
          "path": "README.md",
          "originalPath": null,
          "sha256": "504e417b52bd321a3dda081a6b0b2f6ec481723f1fd47fb63c3342c93a98a584",
          "bytes": 5454
        },
        {
          "status": "??",
          "path": "scripts/dev.ts",
          "originalPath": null,
          "sha256": "8a854790c660cf48b7c56277f7bb9e2d14e4f5e414ddccf5275493b656426147",
          "bytes": 1795
        },
        {
          "status": "??",
          "path": "scripts/make-verification-deck.mjs",
          "originalPath": null,
          "sha256": "236487ef9f1fb064e78f4a488ad68284bf31bb48427f3ddca20bf69f562d6aa9",
          "bytes": 7243
        },
        {
          "status": "??",
          "path": "tsconfig.base.json",
          "originalPath": null,
          "sha256": "dbd6b9a729974cd9194e3b70053e4b8296025ee9ed4ca76df491efbae32dc332",
          "bytes": 411
        },
        {
          "status": "??",
          "path": "vitest.config.ts",
          "originalPath": null,
          "sha256": "048ff81251cda197cdbc7c1689eb28fa05f2397e7b0483f68ba0f4811f59e156",
          "bytes": 686
        }
      ]
    },
    "recordedAt": "2026-07-09T07:49:43.940Z"
  },
  "finalReview": {
    "status": "pass",
    "summary": "독립 적대적 리뷰 PASS: 충실도 리뷰 sha 일치+신선, 93파일 워크트리 무드리프트, 35 아티팩트 전수 해시 검증, PDF 직접 파싱(6p=6슬라이드), AC5 소스 레벨 재검증, V5 편차는 PRD 허용 조항 확인. 발견 4건 전부 non-blocking(후속 후보)",
    "reportPath": ".hoyeon/implement/agent-native-slides-editor/review/final-review.md",
    "reportBytes": 8077,
    "reportSha256": "f00768f5b9182d145ac10dd8c155e4c6ce10e8e8e971e2f59a9d7d4521eba3df",
    "worktreeSnapshot": {
      "capturedAt": "2026-07-09T07:55:47.005Z",
      "headSha": null,
      "statusHash": "051f44c8",
      "entryCount": 93,
      "entries": [
        {
          "status": "??",
          "path": ".gitignore",
          "originalPath": null,
          "sha256": "cbc341979242cba1611756bc0717b61c46d92c990620c69c338758fb4b497cdb",
          "bytes": 101
        },
        {
          "status": "??",
          "path": ".hoyeon/intake/agent-native-slides-editor/prd-handoff.md",
          "originalPath": null,
          "sha256": "27de717479194fe8e1f96ebd2146ff6051be62cd3bd46e462ac8ae68a2798b64",
          "bytes": 10459
        },
        {
          "status": "??",
          "path": ".hoyeon/intake/agent-native-slides-editor/qa-log.md",
          "originalPath": null,
          "sha256": "cad8ccea685493e8e896f7ee8907140f9d2514f6a72810143779fc249e7f62c6",
          "bytes": 14254
        },
        {
          "status": "??",
          "path": ".hoyeon/prd/agent-native-slides-editor/prd.md",
          "originalPath": null,
          "sha256": "cb886a5217afeed8c15a60d866eaf80fa1d9d5b1479c2726a4516d05bcfcf969",
          "bytes": 25236
        },
        {
          "status": "??",
          "path": "agent/SKILL.md",
          "originalPath": null,
          "sha256": "e236928a6fb6358c637bea08850697793ff2776e12458f3e87d79594d5bd33c7",
          "bytes": 5177
        },
        {
          "status": "??",
          "path": "agent/test/hook.test.ts",
          "originalPath": null,
          "sha256": "7613eb7602272524eba544a4ab42498b06143bafa6885b9ce9400d820b03c725",
          "bytes": 2829
        },
        {
          "status": "??",
          "path": "e2e/.deck-run/deck.json",
          "originalPath": null,
          "sha256": "2066533ec394d7b7d160f62c48d928f3a93ec79a4ada4269ac280f007351256c",
          "bytes": 3370
        },
        {
          "status": "??",
          "path": "e2e/.deck-run/guide.md",
          "originalPath": null,
          "sha256": "d6ad8ae94de710104d4525d9d3cc29b615b91e7f8e2e6ee1ba23af9c38fbeaf4",
          "bytes": 44
        },
        {
          "status": "??",
          "path": "e2e/editing.spec.ts",
          "originalPath": null,
          "sha256": "648756962f0e3a72d2d0d9163d8ca87c84c051c744ecc6e6234f3032d23460b7",
          "bytes": 10733
        },
        {
          "status": "??",
          "path": "e2e/fixtures/deck.json",
          "originalPath": null,
          "sha256": "b8a2149bd4634a4ce427929d2ddd398701a13905ddb743980c458f25e05845da",
          "bytes": 2671
        },
        {
          "status": "??",
          "path": "e2e/helpers.ts",
          "originalPath": null,
          "sha256": "acec1cf8bcef8e619fca9e73e1a3ed87963aaa16e11b820277969b407355f851",
          "bytes": 3196
        },
        {
          "status": "??",
          "path": "e2e/prepare-deck.mjs",
          "originalPath": null,
          "sha256": "d04ffb5f805d91f0cb25d94af3011480e8fd4cfad93e8f702443467a2a943b96",
          "bytes": 518
        },
        {
          "status": "??",
          "path": "e2e/smoke.spec.ts",
          "originalPath": null,
          "sha256": "07083a26ec33dc998ae6b7b4e51ed967165820b839aa32581e26d20da853dc62",
          "bytes": 208
        },
        {
          "status": "??",
          "path": "e2e/theme-play-diff.spec.ts",
          "originalPath": null,
          "sha256": "ce468eb627eadbf08db3c64db841e2d2af0be2532fbac730b86f7c69cf7d236a",
          "bytes": 6838
        },
        {
          "status": "??",
          "path": "eslint.config.js",
          "originalPath": null,
          "sha256": "6921833925fe767ba1821b0509e645a33b02566af4147841d5d57f2955cfc789",
          "bytes": 793
        },
        {
          "status": "??",
          "path": "examples/agent-generated-deck/deck.json",
          "originalPath": null,
          "sha256": "01ed63cba995c17c0d5c2d7346a37d03f749c04f8419bedce76146a3cfdea8b9",
          "bytes": 8489
        },
        {
          "status": "??",
          "path": "examples/agent-generated-deck/guide.md",
          "originalPath": null,
          "sha256": "56bd1d69f33d6a29c80158ed86a3195ec595149690d9ce9be5c920aedc96d1e7",
          "bytes": 148
        },
        {
          "status": "??",
          "path": "examples/sample-deck/deck.json",
          "originalPath": null,
          "sha256": "9927aee5c3dc04990b18de4006638b3bc6c3939265eaf95295ac8a59ff5a6a4e",
          "bytes": 5111
        },
        {
          "status": "??",
          "path": "package.json",
          "originalPath": null,
          "sha256": "bed4bba2f3974b001e4a186e5584de48cadba734284655af39a139aa7eeb4537",
          "bytes": 893
        },
        {
          "status": "??",
          "path": "packages/cli/hooks/inject-digest.mjs",
          "originalPath": null,
          "sha256": "161a54b21bb9110e281ce007be734fde522ae8731ace886e51078b2878d9f53e",
          "bytes": 1459
        },
        {
          "status": "??",
          "path": "packages/cli/package.json",
          "originalPath": null,
          "sha256": "e0090f246e2f543436b3141ba368a40081762f8fe31fa83a18f40a68d91652c0",
          "bytes": 840
        },
        {
          "status": "??",
          "path": "packages/cli/src/bin.ts",
          "originalPath": null,
          "sha256": "62b21a53504d80a672445dcd9ef058af9087aefd2aad1b371c02d63489a40ad6",
          "bytes": 3465
        },
        {
          "status": "??",
          "path": "packages/cli/src/export.ts",
          "originalPath": null,
          "sha256": "2ccfdbcbc2d7e43a4bddec98493e8cf98cc0367f5bda74f0ccfcafaf0b3057cb",
          "bytes": 2844
        },
        {
          "status": "??",
          "path": "packages/cli/src/index.ts",
          "originalPath": null,
          "sha256": "f8ae33bffba91f1daf64187bb6fb00ed8a2cfb5553ab4c4bb4f57fa1fcabe0dc",
          "bytes": 216
        },
        {
          "status": "??",
          "path": "packages/cli/src/init.ts",
          "originalPath": null,
          "sha256": "d41a7694de346c3aba6047e6619694ece93fd8ccee235838bf2eb2679c202da2",
          "bytes": 2658
        },
        {
          "status": "??",
          "path": "packages/cli/src/sample-deck.ts",
          "originalPath": null,
          "sha256": "d8ca56dfdd27499f678847993f48187ed77e31e9c0bb96043afbf07e6b15116a",
          "bytes": 3038
        },
        {
          "status": "??",
          "path": "packages/cli/src/serve.ts",
          "originalPath": null,
          "sha256": "777a40d92e22285248f0d3f5a85819dd6340526996c897183d6bb33baaa4c322",
          "bytes": 2253
        },
        {
          "status": "??",
          "path": "packages/cli/test/export/export.test.ts",
          "originalPath": null,
          "sha256": "7b74785132f93cf7a1d67bd18b0ebc4816128758d138c792e84a4c1ee4b0d34e",
          "bytes": 5488
        },
        {
          "status": "??",
          "path": "packages/cli/tsconfig.json",
          "originalPath": null,
          "sha256": "de13c968b4221a080e618f284deec4a2a1375eecf825b3e39defb57e12b420e1",
          "bytes": 145
        },
        {
          "status": "??",
          "path": "packages/design-sets/package.json",
          "originalPath": null,
          "sha256": "ab6f41a3f1137d8b6eda31893e90dd8c919f056851bfdcff7df94151a552a410",
          "bytes": 424
        },
        {
          "status": "??",
          "path": "packages/design-sets/src/index.ts",
          "originalPath": null,
          "sha256": "5a8fbfddd4ea5d9cf682a93edac595ed5c369d3cfd019355f4d08fa1170aca24",
          "bytes": 115
        },
        {
          "status": "??",
          "path": "packages/design-sets/src/layouts.ts",
          "originalPath": null,
          "sha256": "0cf97e565df4a3c00db084724da57b407194f468dbec139132cc0c1dab8aa6f9",
          "bytes": 2804
        },
        {
          "status": "??",
          "path": "packages/design-sets/src/resolve.ts",
          "originalPath": null,
          "sha256": "3539758b1c0c66d26881870692294b3071939c34bc8205a4bfa11525788c70eb",
          "bytes": 2627
        },
        {
          "status": "??",
          "path": "packages/design-sets/src/sets.ts",
          "originalPath": null,
          "sha256": "5597f1df9012c4625a1315dd1ed6e5179d36a9c8b76658686f25a09e14d00e6f",
          "bytes": 9194
        },
        {
          "status": "??",
          "path": "packages/design-sets/src/types.ts",
          "originalPath": null,
          "sha256": "b59dbea45337238d57e53a0ae1991aca5dab0ee386b6030fdc91d60a3056d705",
          "bytes": 1766
        },
        {
          "status": "??",
          "path": "packages/design-sets/tsconfig.json",
          "originalPath": null,
          "sha256": "de13c968b4221a080e618f284deec4a2a1375eecf825b3e39defb57e12b420e1",
          "bytes": 145
        },
        {
          "status": "??",
          "path": "packages/editor/index.html",
          "originalPath": null,
          "sha256": "b09f23c87fe51467f102fc2d2d87a0dc61b46d0a0734d7b4e10862e3a3469071",
          "bytes": 304
        },
        {
          "status": "??",
          "path": "packages/editor/package.json",
          "originalPath": null,
          "sha256": "55d4c90d7a250596276c94a67273de6f7d9c8d2a054de45effb1123f089fa0bf",
          "bytes": 682
        },
        {
          "status": "??",
          "path": "packages/editor/src/api.ts",
          "originalPath": null,
          "sha256": "a90d88af2c1db809e5f64e0851d0bdc8410cbc7a5c729fedd21ae36dd4e16941",
          "bytes": 3682
        },
        {
          "status": "??",
          "path": "packages/editor/src/App.tsx",
          "originalPath": null,
          "sha256": "c4cad35288b74915172f0ec1fdc7eb46670ff28b8ef9a255f4da69371abf71ba",
          "bytes": 2385
        },
        {
          "status": "??",
          "path": "packages/editor/src/components/CanvasStage.tsx",
          "originalPath": null,
          "sha256": "2d4e42c9ace116d99821b786a6427a039b9216940b4b5fd38109f22d3a7aaf7d",
          "bytes": 20805
        },
        {
          "status": "??",
          "path": "packages/editor/src/components/Inspector.tsx",
          "originalPath": null,
          "sha256": "72f0c8477c0cbc828ffa6929709a40d99d0d19dadfba36a4e94b50e5bdc6879d",
          "bytes": 17275
        },
        {
          "status": "??",
          "path": "packages/editor/src/components/Panels.tsx",
          "originalPath": null,
          "sha256": "df73cf432a803bfcc50dfd7772262a5cd6ec654f10d5c90d886403a944b011e8",
          "bytes": 8066
        },
        {
          "status": "??",
          "path": "packages/editor/src/components/PlayMode.tsx",
          "originalPath": null,
          "sha256": "ec3500bfb5678df1363a4933f4121f9e5ed39f00ac5b1df48f261f4ee76e4c78",
          "bytes": 3446
        },
        {
          "status": "??",
          "path": "packages/editor/src/components/PresenterView.tsx",
          "originalPath": null,
          "sha256": "bdbbae28879efc8a2f0d935aa5789d7d55d1f64986e422f059642bf38abc3ef0",
          "bytes": 4474
        },
        {
          "status": "??",
          "path": "packages/editor/src/components/PromptBar.tsx",
          "originalPath": null,
          "sha256": "dd4503b5f13b8e42dbae137497d33342c6d17cde4ebcb96eb13839c6bd4efefe",
          "bytes": 5077
        },
        {
          "status": "??",
          "path": "packages/editor/src/components/SlideSidebar.tsx",
          "originalPath": null,
          "sha256": "18e4235bf7fe1161b6b15915e7bd8e00e934de45f2ebf7f7342cb352dbaebd34",
          "bytes": 4554
        },
        {
          "status": "??",
          "path": "packages/editor/src/components/Topbar.tsx",
          "originalPath": null,
          "sha256": "8b6f7f48943b8de4b47f7b5db54ca47dea7046001f7626e6eecf1b849e58706f",
          "bytes": 3352
        },
        {
          "status": "??",
          "path": "packages/editor/src/index.css",
          "originalPath": null,
          "sha256": "1b43f2b2e44e651adcb0d3ad635a01062fd8d39fc1d209bbccec6b8f4402c9bd",
          "bytes": 789
        },
        {
          "status": "??",
          "path": "packages/editor/src/main.tsx",
          "originalPath": null,
          "sha256": "8c9f8791b7df941efb1b1e10fdd916ca34d52ecc342f90e9c5bc742fc8628425",
          "bytes": 231
        },
        {
          "status": "??",
          "path": "packages/editor/src/snap.ts",
          "originalPath": null,
          "sha256": "6860d4291f659adfeb695de79f331c796e8172f953ff2bc53bb4b64d0751bb3a",
          "bytes": 2380
        },
        {
          "status": "??",
          "path": "packages/editor/src/state.tsx",
          "originalPath": null,
          "sha256": "a190b464395ef158baf91f4bbc7e69415347e37026cdd24e5e23aacdccb29f2c",
          "bytes": 5650
        },
        {
          "status": "??",
          "path": "packages/editor/tsconfig.json",
          "originalPath": null,
          "sha256": "2ad97996df1e6cef040ef753426ba8768f252a08b142a2a1b8272f3b22e3b16e",
          "bytes": 314
        },
        {
          "status": "??",
          "path": "packages/editor/vite.config.ts",
          "originalPath": null,
          "sha256": "54ddfc586ac838ce6afcd3ccac1670b8db546d993c5a37181b24db352fcbe7be",
          "bytes": 882
        },
        {
          "status": "??",
          "path": "packages/renderer/package.json",
          "originalPath": null,
          "sha256": "e1805f67e318a9153d3a50c6db82273406dcb52d8fa3f819f8d6d7c8ad616650",
          "bytes": 474
        },
        {
          "status": "??",
          "path": "packages/renderer/src/document.ts",
          "originalPath": null,
          "sha256": "13bd95327b7f4691760d7397c28c1e35596df6e7641beb0a0180f8ed0e87c8c4",
          "bytes": 4160
        },
        {
          "status": "??",
          "path": "packages/renderer/src/index.ts",
          "originalPath": null,
          "sha256": "ed0b6c4fcf0fdbb9f65ccd1f6dd57e98529a2ec5d275f729027c75b58ed80d59",
          "bytes": 60
        },
        {
          "status": "??",
          "path": "packages/renderer/src/render.ts",
          "originalPath": null,
          "sha256": "1ee5e66d36afafd2fb4de5b9fba6cead1db9808df12bcd65702a972e31e5303e",
          "bytes": 6724
        },
        {
          "status": "??",
          "path": "packages/renderer/tsconfig.json",
          "originalPath": null,
          "sha256": "72ffb922c6b19982bc079eb06ed09a37f44747e515ad15862599a4d2403bc776",
          "bytes": 215
        },
        {
          "status": "??",
          "path": "packages/schema/package.json",
          "originalPath": null,
          "sha256": "4674fea64459e1066432c215092de49e3ebe86249276e1ca2abb25c1d0c18aea",
          "bytes": 393
        },
        {
          "status": "??",
          "path": "packages/schema/src/diff.ts",
          "originalPath": null,
          "sha256": "e8d7b0260d05f32cac96a85d11b90dbd8093d379c528972713529c5b73fb6649",
          "bytes": 6555
        },
        {
          "status": "??",
          "path": "packages/schema/src/history.ts",
          "originalPath": null,
          "sha256": "52c7644c6d507c1578a696ce8ba2dd9c699d444297d8be237039f53d82f956d9",
          "bytes": 11923
        },
        {
          "status": "??",
          "path": "packages/schema/src/ids.ts",
          "originalPath": null,
          "sha256": "2a9f9b23c24b14d740c2489ceff092bb1476c6fbfa0e4f592a2b407b1745f103",
          "bytes": 570
        },
        {
          "status": "??",
          "path": "packages/schema/src/index.ts",
          "originalPath": null,
          "sha256": "e0b0299918f58a2eb16612ddf3c1d8efc24428f99c014eac04fa1f1273e6f043",
          "bytes": 168
        },
        {
          "status": "??",
          "path": "packages/schema/src/ops.ts",
          "originalPath": null,
          "sha256": "ee61479dd3d0bbdaddc6446ba8ab5a7d17ee933ad8bd7f547fdac6f006de6e0a",
          "bytes": 11565
        },
        {
          "status": "??",
          "path": "packages/schema/src/types.ts",
          "originalPath": null,
          "sha256": "83bab2c529940253b798cc05e334729a4e053f6afaed9b30f80c8d7fd5d37032",
          "bytes": 3109
        },
        {
          "status": "??",
          "path": "packages/schema/src/validate.ts",
          "originalPath": null,
          "sha256": "d18736991043ecc815d341df0401f6c967adac37aac39eaebc23819bf6425905",
          "bytes": 12062
        },
        {
          "status": "??",
          "path": "packages/schema/test/fixtures.ts",
          "originalPath": null,
          "sha256": "0ed990c7281edd721332ada3937ea743565d06f6101e64164a0a8d303591aef8",
          "bytes": 1583
        },
        {
          "status": "??",
          "path": "packages/schema/test/history/history.test.ts",
          "originalPath": null,
          "sha256": "7ceb8957eff7bb90a4d6d9692cdb05d73b85c6d6939b9c92007cb2f414ebd4de",
          "bytes": 8428
        },
        {
          "status": "??",
          "path": "packages/schema/test/schema/smoke.test.ts",
          "originalPath": null,
          "sha256": "fc140cba2da16e6434f9ae859a01474a9d1f45a690d58db07dbef0eb6dde4b3d",
          "bytes": 220
        },
        {
          "status": "??",
          "path": "packages/schema/test/schema/validator.test.ts",
          "originalPath": null,
          "sha256": "8fae029848c84cbf3c0817436c94b683f8c1a56b73c3723356470e629afe02ca",
          "bytes": 4778
        },
        {
          "status": "??",
          "path": "packages/schema/tsconfig.json",
          "originalPath": null,
          "sha256": "1a9f0873fec04475a675b9b11b9402a9eca94c930c65a199019538b9f521b861",
          "bytes": 137
        },
        {
          "status": "??",
          "path": "packages/server/package.json",
          "originalPath": null,
          "sha256": "0f51567fadfa976a0439e9522450ee7f211ea3e9c0babb9e45b2ffe9a157be20",
          "bytes": 797
        },
        {
          "status": "??",
          "path": "packages/server/src/assets.ts",
          "originalPath": null,
          "sha256": "93e026105613e4b93b5e08da4edc0277fe4129819e678e4a69469e65a91bcbac",
          "bytes": 2995
        },
        {
          "status": "??",
          "path": "packages/server/src/deck-server-bin.ts",
          "originalPath": null,
          "sha256": "9c511c894cfe7e709427803477c017828a007a0aa139f72712514937919b0c0e",
          "bytes": 982
        },
        {
          "status": "??",
          "path": "packages/server/src/deck-store.ts",
          "originalPath": null,
          "sha256": "b261b8252a6c2c8db71c2b7218a2c3ca1e774ef1596ed4a1cfd5fd14fb336059",
          "bytes": 12760
        },
        {
          "status": "??",
          "path": "packages/server/src/guidelines.ts",
          "originalPath": null,
          "sha256": "9545665c96ba233d71a1da434e0ed578f0c2aad7cc2fd6a4145c252dac1e475a",
          "bytes": 2091
        },
        {
          "status": "??",
          "path": "packages/server/src/http.ts",
          "originalPath": null,
          "sha256": "c0378fe6871cc502611815f934d9d2d4692c872bb28a4b2441fedf36adb4d057",
          "bytes": 9346
        },
        {
          "status": "??",
          "path": "packages/server/src/index.ts",
          "originalPath": null,
          "sha256": "06894d14f6ead5e32f88cc66b4ab422fe94f659439ee00035af1e928e593a049",
          "bytes": 210
        },
        {
          "status": "??",
          "path": "packages/server/src/mcp-bin.ts",
          "originalPath": null,
          "sha256": "bc1b765bfa6063f845279f5153d63cb205280f61ba0bdb0dccbf29f4aefe61de",
          "bytes": 1300
        },
        {
          "status": "??",
          "path": "packages/server/src/mcp.ts",
          "originalPath": null,
          "sha256": "affc1ae27329f01b41e3a5cbf91fa1d514df6594bd8659604fae9cdf74420bd5",
          "bytes": 6066
        },
        {
          "status": "??",
          "path": "packages/server/src/screenshot.ts",
          "originalPath": null,
          "sha256": "84c062d635e2cb946a2f39f2da20b80d9cc572541b781006ceb35d5c8eca1544",
          "bytes": 1614
        },
        {
          "status": "??",
          "path": "packages/server/src/server.ts",
          "originalPath": null,
          "sha256": "8bc32a55299c9c02d5458bb46d74381a5ea88cadc0e12874ba0bf5ab95929b29",
          "bytes": 3532
        },
        {
          "status": "??",
          "path": "packages/server/test/mcp/mcp.test.ts",
          "originalPath": null,
          "sha256": "558b39e390354fc81c725ee6bff75389a48bcaea56d57bff748437321f2e5c31",
          "bytes": 11083
        },
        {
          "status": "??",
          "path": "packages/server/tsconfig.json",
          "originalPath": null,
          "sha256": "51d4751aafc1547a477247217ac8ed8a8facf9650a82b27f13847814af2358e9",
          "bytes": 193
        },
        {
          "status": "??",
          "path": "playwright.config.ts",
          "originalPath": null,
          "sha256": "0dab7d7224f40b51f21a0f6164b5382860612bdf0142d9d49659e0cf4946af32",
          "bytes": 655
        },
        {
          "status": "??",
          "path": "pnpm-lock.yaml",
          "originalPath": null,
          "sha256": "69c08aa61101331de896445ebd2d82c81f131cee9b48689f55c26dbc96c2fad7",
          "bytes": 123651
        },
        {
          "status": "??",
          "path": "pnpm-workspace.yaml",
          "originalPath": null,
          "sha256": "2a4b22e2df4a6f3fb3c355deea68a29820627a9379f0dd781a1409eeba90b40d",
          "bytes": 125
        },
        {
          "status": "??",
          "path": "README.md",
          "originalPath": null,
          "sha256": "504e417b52bd321a3dda081a6b0b2f6ec481723f1fd47fb63c3342c93a98a584",
          "bytes": 5454
        },
        {
          "status": "??",
          "path": "scripts/dev.ts",
          "originalPath": null,
          "sha256": "8a854790c660cf48b7c56277f7bb9e2d14e4f5e414ddccf5275493b656426147",
          "bytes": 1795
        },
        {
          "status": "??",
          "path": "scripts/make-verification-deck.mjs",
          "originalPath": null,
          "sha256": "236487ef9f1fb064e78f4a488ad68284bf31bb48427f3ddca20bf69f562d6aa9",
          "bytes": 7243
        },
        {
          "status": "??",
          "path": "tsconfig.base.json",
          "originalPath": null,
          "sha256": "dbd6b9a729974cd9194e3b70053e4b8296025ee9ed4ca76df491efbae32dc332",
          "bytes": 411
        },
        {
          "status": "??",
          "path": "vitest.config.ts",
          "originalPath": null,
          "sha256": "048ff81251cda197cdbc7c1689eb28fa05f2397e7b0483f68ba0f4811f59e156",
          "bytes": 686
        }
      ]
    },
    "recordedAt": "2026-07-09T07:55:47.005Z"
  },
  "evidenceHash": "eada776d"
}
```

## PRD §12 Report Contract Addendum

### Status

Done (구현·자동 검증 완료. H1~H4 사람 게이트는 판정 대기 — 아래 참조).

### 사용자 가시 변경

- CLI: `presentation-king init [dir] [--set --title]` / `serve [dir] [--port --no-open]` / `export [dir] [--format bundle|pdf|all --out]` / `mcp [dir]` (npx 실행 가능, bin: packages/cli/dist/bin.js)
- 에디터 화면: 슬라이드 사이드바(썸네일/추가/복제/삭제/드래그 재정렬), 캔버스(드래그+스냅, 리사이즈 핸들, 인라인 편집, 마퀴/shift/Cmd+A 멀티선택, 화살표 nudge), 인스펙터(팔레트, 토큰 스타일+hex, z-order, 정렬/분배, 노트/배경), 상단바(테마 전환, undo/redo, 체크포인트/Changes/가이드 패널, 발표자, 재생), 프롬프트 바(핀+메모, 대기 모드 프롬프트, 에이전트 대기 표시), diff 뷰(변경 목록/하이라이트/이전 상태 토글)
- MCP 도구: get_deck, get_selection, apply_ops, get_screenshot, get_guidelines, get_user_changes, ack_user_changes, wait_for_prompt, get_deck_info
- hook: packages/cli/hooks/inject-digest.mjs + README 스니펫, 에이전트 문서 agent/SKILL.md, README.md

### 구조 준수 (D1/단일 렌더러/MCP 주경로)

- D1: DeckStore 단일 쓰기 큐(promise 체인)로 사람/에이전트/undo/복원 직렬화. MCP stdio는 씬 클라이언트(HTTP 루프백), 서버 부재 시 헤드리스 자동 기동(인프로세스; 접근은 HTTP 경유로 동일 경로) — V4가 에디터 미기동 상태로 검증
- 단일 렌더러: packages/renderer의 renderSlide 하나를 에디터 캔버스/export 번들/PDF 인쇄/MCP 스크린샷이 공유
- MCP 주경로: 파일 직접 수정은 감지(검증기)+깨진 요소 표시+persist 시 원본 보존만. 자동 병합 없음

### 추가된 자동 테스트와 막는 회귀

- packages/schema/test/schema (14): 스키마 위반 침투·검증기 완화 회귀
- packages/schema/test/history (14): undo 레인 혼합, 체크포인트 복원 파괴, 다이제스트 누락, diff 오분류 회귀
- packages/server/test/mcp (12): 블라스트 반경 완화, 다이제스트 소비, wait_for_prompt 왕복, 헤드리스 토폴로지 회귀
- packages/cli/test/export (4): 번들 외부요청 유입, PDF 페이지 수, 로컬라이즈, init 토큰 규칙 회귀
- agent/test (4): hook 스니펫 출력/무소음 회귀
- e2e (18): 편집 12종 핵심 플로우, AC1 렌더링, 테마 전환, 재생/발표자, 핀/프롬프트/가이드 UI, diff 뷰 UI 회귀

### 사람 검증(H1~H4) 준비 상태

- H3 샘플 덱: `examples/agent-generated-deck` (에이전트 레인 apply_ops 3배치로 생성한 6슬라이드 실덱, 체크포인트 3개 유지)
- 실행: `node packages/cli/dist/bin.js serve examples/agent-generated-deck` (또는 pnpm build 후 아무 덱). 참고 스크린샷: artifacts/screenshots/agent-deck-*.png
- H1: 세 셋 비교는 `node packages/cli/dist/bin.js init /tmp/d --set <id>` 3회 + serve
- H4(네이밍): npm 퍼블리시 전 결정 필요. 퍼블리시 시 사용자 npm 계정 필요(PRD §4.1)

### 미완료 항목·리스크·후속 후보

- 사람 게이트 H1(셋 시각 품질)/H2(조작 손맛)/H3(프롬프트 없는 마감)/H4(네이밍) 미판정
- D6 성능 봉투(50슬라이드/100요소, PDF 30초) 미측정 — PRD상 목표치, 미달 시 성능 작업으로 대응
- 후속 후보: 슬라이드 구간(범위) 핀 UI 노출(서버 모델은 지원), MCP 인프로세스 서버 수명 분리(detached spawn), 에디터 dist를 CLI 패키지에 번들(npm 배포 준비), PPTX/호스팅/레이아웃 전환(명시적 non-goal 유지)
