# Context Notes

- PRD: .hoyeon/prd/agent-native-slides-editor/prd.md

## Coverage Check (main agent, post plan-execution)

- PRD intent sources 읽음: `.hoyeon/intake/agent-native-slides-editor/prd-handoff.md` (150줄), qa-log.md 존재 확인. PRD §4.3 결정 추적성과 핸드오프 내용 일치.
- 실행 플랜: T1~T14 → N1~N14 1:1 매핑, 미매핑 스코프 없음.
- 검증 커버리지: V1~V7이 AC1~AC14 전부 커버 (AC1:V2, AC2:V2+V5, AC3:V5, AC4:V3, AC5:V4, AC6:V3+V4, AC7:V4, AC8:V4, AC9:V6, AC10:V6, AC11:V5, AC12:V7, AC13:V4, AC14:V3+V5).
- 플랜 경고 처리:
  - T1/T3 AC 미매핑: 인프라 태스크(하네스, 공유 렌더러). AC는 다운스트림 태스크에서 검증됨. 문제 없음.
  - T12 요구사항 미매핑: PRD가 명시한 순수 검증 태스크. 문제 없음.
  - weak_graph_no_dependencies / repeated_write_scope: 플래너가 의존성을 추론하지 못함. 실제로는 T1→T2→(T3,T6)→... 순서 의존이 있으므로 **병렬 가이던스에 의존하지 않고 코디네이터가 순차(실제 의존 순서) 작업**한다.
  - browser-server-missing: 그린필드라 dev 스크립트가 아직 없음. T1에서 `pnpm dev` 확립으로 해소.
- 리뷰 프로파일: auto가 high-risk 부여(키워드 매칭; 실제로는 로컬 도구로 DB/인증/결제 없음). 보수적 프로파일 유지 — 전체 적대적 리뷰 수행.
- 구조 락 확인: TS 모노레포(스키마+검증기/공유 렌더러/에디터/데크 서버+MCP/CLI), 단일 렌더러, 단일 데크 서버+단일 쓰기 큐, MCP 주경로, 공통 이벤트 로그. 이 구조로 구현.

## Architecture Decisions (구현 도출, 구조 락 내)

- pnpm workspaces 모노레포. 패키지: `packages/schema`(스키마+검증기+ops 타입), `packages/design-sets`(디자인 셋 3종 데이터), `packages/renderer`(공유 DOM 렌더러), `packages/server`(데크 서버+MCP), `packages/editor`(React+Tailwind, Vite), `packages/cli`(init/serve/export). design-sets 분리는 §5 경계 신호의 세분화로 구조 락 위반 아님.
- 스키마 검증: zod 기반 + 위치 특정 오류 매핑(slide/element 인덱스+ID 포함 경로).
- 이벤트 로그: 모든 적용 op가 {seq, actor, ops, inverseOps} 이벤트 생성. 사람 undo = 사람 레인 이벤트의 inverse 적용. 에이전트 체크포인트 = apply_ops 배치 경계 + 덱 스냅샷, 복원은 스냅샷 재설정을 새 이벤트로 기록(히스토리 선형 유지). diff는 이벤트 로그에서 도출.
- 대상 소멸 undo 항목은 알림과 함께 no-op (PRD deferred 기본 방향 채택).
- wait_for_prompt 타임아웃 기본 55초(MCP 클라이언트 도구 타임아웃 60초 편차 고려), "no prompt" 응답으로 재호출 유도. 문서에 명시.
- 데크 서버 발견: `<deck>/.pk/server.json` (port/pid + health check). MCP stdio 진입점은 실행 중인 데크 서버가 있으면 재사용, 없으면 **인프로세스로 헤드리스 기동**하고 HTTP 루프백으로만 접근(씬 클라이언트 경로 동일). D1의 "자동 기동해 연결"을 충족하며 단일 서버+단일 쓰기 큐 구조 보존. 알려진 한계: MCP가 기동한 서버는 MCP 프로세스 수명을 따름(에이전트 세션 종료 시 에디터가 그 서버를 쓰고 있었다면 재시작 필요) — v1 수용, README/SKILL에 별도 명시하지 않은 미세 수명 이슈로 후속 후보.
- 스코프 #3 "페이지 전체" 선택: 마퀴 + Cmd+A(전체 선택) 둘 다 제공.
- R6 "구간" 핀: AC7 계약은 요소/페이지만 명시 → UI는 요소 핀 + 현재 슬라이드 핀 제공(슬라이드 범위 다중 핀은 서버 모델(slideIds[])은 지원, UI는 v1 미노출). AC 수준 충족.
- 스크린샷/PDF: Playwright Chromium 공유 경로(단일 렌더러 원칙 준수).
