---
topic: "agent-native-slides-editor"
status: "complete"
target_handoff: "prd"
where: "greenfield"
created_at: "2026-07-09"
updated_at: "2026-07-09"
question_count: 9
normalization_policy: "raw-capture-with-checkpoint-backfill"
normalization_checkpoint_every: 10
final_auditor_agent_id: "a7ecfba7635083399"
final_auditor_status: "pass"
---

# Intake Q&A Log: agent-native-slides-editor

## Current Understanding

**합의된 한 문장 목표 (사용자 확인 완료):**
> Claude Code/Codex 사용자가 에이전트로 슬라이드(JSON 씬그래프, 고정 캔버스+안정 ID)를 생성하고, 로컬 웹 에디터(CLI로 실행)에서 마우스/키보드로 직접 마감하며, 선택·가이드·사용자 변경 이력이 MCP를 통해 블라스트 반경이 보장된 채로 에이전트와 오가고, 디자인 셋 3종으로 일관된 품질을 내며, 정적 번들과 PDF로 export되는 BYO-Agent 프레젠테이션 도구를 그린필드로 만든다.

사전 컨텍스트 (/discuss 세션 확정 사항):
- BYO-Agent 포지셔닝: Gamma 경쟁이 아니라 "이미 Claude Code/Codex 쓰는 개발자가 무료로 쓰는 도구". AI 미내장, 추론 비용은 사용자 구독 부담.
- 슬라이드 = 고정 캔버스(1280×720) + 절대 좌표 + 안정 ID. 자유형 HTML은 관성이었을 뿐 포기.
- 사람-퍼스트 undo: 사람 편집 히스토리(Cmd+Z)와 에이전트 변경 체크포인트 레인 분리.
- 블라스트 반경 보장: 선택-프롬프트 시 선택 밖 불변.
- v1 성공 기준: "에이전트가 뽑은 실제 덱 하나를, 프롬프트 없이 마우스/키보드만으로 최종본까지 마감할 수 있다."
- 품질 우선순위: 에디터 사용자경험 + MCP 에이전트 연동이 제품의 핵심 축 (Q8에서 사용자 재강조).

## Intake Cursor

- next_question: 없음 (인테이크 종료)
- latest_misunderstanding_check: Q6 직전 - "테마 전환만 지원"은 기존 덱 얘기고 덱 생성 시엔 셋의 레이아웃 템플릿이 함께 따라옴 → 사용자 이의 없음(통과)
- outstanding_raw_entries: 0
- next_checkpoint_at: n/a

## Axis Map

| Axis | Track | Why | Closure status | Evidence / notes |
| --- | --- | --- | --- | --- |
| Product | selected | 문제/타겟/성공 기준 | resolved | /discuss 인사이트 + 한 문장 목표 확인 |
| Scope | selected | v1 편집 기능 목록, export 범위, non-goals | resolved | Q4, Q7 |
| UX/design | selected | 에디터 UX 핵심, 디자인 셋 4층 구조, 가이드 2층 | resolved | Q5, Q6, Q8 |
| Technical | selected | 실행 형태, 포맷, MCP 연동, 변경 인식 | resolved | Q1, Q2, Q3, Q9 |
| Verification | selected | 검증 방법 시드 | resolved | Q8 (assumption 채택) |
| Risk | watch | 로컬 도구, PII/프로덕션 데이터 없음 | resolved | 파일 덮어쓰기/동시 편집 충돌만 설계 시 주의 |
| Operation | watch | npm+MIT 오픈소스, 네이밍 보류 | resolved | Q8. 최종 네이밍은 human decision |
| Documented-domain | not-selected | 그린필드 빈 레포 | resolved | 빈 레포 확인 (2026-07-09) |

## Raw Q&A

### Q1: 제품 실행 형태
- axis: Technical
- status: normalized
- asked: 에디터를 어떤 형태로 실행하게 할까? (CLI+로컬 웹 에디터 / 데스크톱 앱 / 호스팅 웹앱)
- recommended: CLI + 로컬 웹 에디터
- answer: CLI + 로컬 웹 에디터 채택. npx로 로컬 서버 + 브라우저 에디터, 파일이 source of truth, npm 배포.
- immediate_notes: BYO-Agent 구조에 정합. 데스크톱 앱/호스팅 웹앱은 non-goal.
- needs_normalization: false

### Q2: source of truth 포맷
- axis: Technical
- status: normalized
- asked: 덱의 source of truth 포맷 (JSON 씬그래프+html탈출구 / HTML+data-id 규약 / JSON+HTML 병행)
- recommended: JSON 씬그래프 + html-embed 탈출구
- answer: JSON 씬그래프 채택. 타입 있는 요소(text/image/shape 등) + 절대좌표 + 안정 ID, 특수 표현은 html-embed 요소 타입. 에디터가 JSON→캔버스 렌더링, 에이전트도 JSON을 읽고 씀.
- immediate_notes: ADR 후보. HTML은 렌더 산출물로 강등.
- needs_normalization: false

### Q3: 에이전트 연동 방식
- axis: Technical
- status: normalized
- asked: 에이전트 연동 기본 경로. 최초 파일 규약 추천 → 사용자가 "MCP가 나으려나"로 재검토 요청 → 트레이드오프 재제시 후 재질문.
- recommended: (재질문에서) MCP 서버 주경로
- answer: MCP 서버 주경로 채택. get_selection / apply_ops / get_screenshot / get_guidelines 등 도구 제공. 블라스트 반경은 apply_ops가 쓰기 시점에 강제. 파일 직접 수정은 예외 경로로 감지/복구만 지원.
- immediate_notes: 사용자가 신뢰 약속(블라스트 반경, undo 레인) 강제력을 우선시하여 초기 추천을 뒤집음. get_screenshot으로 에이전트 시각 피드백. Pencil 모델과 유사.
- needs_normalization: false

### Q4: v1 편집 기능 목록 (배치 가정 블록)
- axis: Scope
- status: normalized
- asked: 11개 포함 + 5개 제외 항목을 기본 가정으로 제시
- recommended: 목록 그대로 채택
- answer: "딱 맞다" - 단 발표자 보기는 제외에서 포함으로 이동 (총 12개 포함).
- immediate_notes: 포함 = 이동/리사이즈(스냅), 텍스트 인라인, 멀티선택, 토큰 범위 스타일 변경, 요소 추가/삭제/복제, z-order, 슬라이드 조작, 사람레인 undo+에이전트 체크포인트, 선택→프롬프트 첨부, 정렬/분배, 재생 모드, 발표자 보기. 제외 = 애니메이션 편집, 펜 드로잉, 표/차트 셀 편집(html-embed로 에이전트 위임), 실시간 협업.
- needs_normalization: false

### Q5: 디자인 셋 v1 구성
- axis: UX/design, Scope
- status: normalized
- asked: (a) 셋 개수 (b) 중간 리테마 (c) 레이아웃 번들 여부. 중간에 사용자가 셋의 구성 요소 질문 → 4층 해부도 설명 후 결정.
- recommended: 3개 / 테마 전환만 / 셋에 번들+내부 레이어 분리
- answer: 셋 3개(예: 미니멀 라이트, 다크 테크, 볼드 비즈니스), 중간 전환은 테마(토큰/스타일 사전)만, 레이아웃 재배치 미지원, 레이아웃 템플릿은 셋에 번들하되 스키마상 독립 레이어.
- immediate_notes: 디자인 셋 = 토큰 + 요소 스타일 사전 + 레이아웃 템플릿 + 에이전트 지침의 4층. 요소는 토큰 참조로만 스타일링(자유 hex는 탈출구).
- needs_normalization: false

### Q6: 사용자 가이드 주입 (Human System Prompt)
- axis: UX/design, Technical
- status: normalized
- asked: 가이드 범위 (전역+덱 2층 / 덱만 / 전역만)
- recommended: 전역 + 덱 단위 2층
- answer: 2층 채택. 마크다운 파일, 에디터 설정 패널에서 편집, MCP get_guidelines가 디자인 셋 지침과 병합 제공.
- immediate_notes: 오해 점검 통과 (레이아웃 셋 요구는 덱 생성 시 번들 템플릿으로 충족).
- needs_normalization: false

### Q7: 에셋 분리 + export 범위
- axis: Scope, Technical
- status: normalized
- asked: 배포 가능 구조 범위
- recommended: 정적 export 명령까지
- answer: 사용자 상향 - 정적 export(자기완결형 번들) + PDF export까지 v1 포함. PPTX는 non-goal. 에셋은 덱 폴더 assets/ 로컬 저장, deck.json 상대경로 참조. 호스팅/공유 서비스는 non-goal.
- immediate_notes: PDF는 Chromium 인쇄 경로(렌더러 재사용)가 자연스러움.
- needs_normalization: false

### Q8: 저위험 가정 블록 (5건 배치)
- axis: Technical, Verification, Operation
- status: normalized (사용자 확인으로 assumption → confirmed)
- asked: 외부 이미지 로컬라이즈 / 기술 스택 / npm+MIT, 네이밍 보류 / 검증 방법 / 지원 환경·덱 생성 경로
- recommended: 전부 기본값
- answer: "어어 그거 맞아" - 5건 모두 채택. "에디터 사용자경험이 핵심, MCP 에이전트 연동이 중요" 강조.
- immediate_notes: 스택 = TS 모노레포, React+Tailwind 에디터, DOM 렌더러(export HTML과 공유), Node CLI, Playwright PDF. 검증 = 스키마 검증기+단위, Playwright E2E, MCP 통합 테스트, 성공 기준은 사람 검증. Chromium 최신 공식 지원. CLI init + MCP 덱 생성.
- needs_normalization: false

### Q9: 사용자 변경 인식 (편집 세션 + hook)
- axis: Technical, UX/design
- status: normalized
- asked: (사용자 발제) 사람의 수동 변경을 에이전트가 다음 작업 때 인식 - hook, "수정모드" 필요성
- recommended: 편집 세션 단위 자동 묶음 + MCP 호출 시 사용자 변경 다이제스트 자동 제공 + 선택 설치용 Claude Code hook 스니펫
- answer: 해석 제시 후 최종 목표 문장("사용자 변경 이력이 MCP를 통해 오가고")에 포함하여 사용자 확인 완료. 명시적 모드 스위치 없이 편집 세션 개념 채택.
- immediate_notes: undo용 편집 이벤트 로그 재사용. v1 스코프 추가 요구.
- needs_normalization: false

## Normalized Decisions, Assumptions, And Open Questions

- confirmed:
  - BYO-Agent 포지셔닝, AI 미내장, MCP 주경로 (get_selection / apply_ops / get_screenshot / get_guidelines / 변경 다이제스트)
  - source of truth = deck.json (JSON 씬그래프, 고정 캔버스 1280×720, 절대좌표, 안정 ID, html-embed 탈출구)
  - CLI + 로컬 웹 에디터 (npx, npm 배포), 파일 직접 수정은 예외 경로(감지/복구)
  - v1 편집 기능 12종 + 재생/발표자 보기, non-goal 4종
  - 디자인 셋 3종 × 4층 구조(토큰/스타일 사전/레이아웃 템플릿/에이전트 지침), 테마 전환만 지원
  - 가이드 2층(전역+덱), get_guidelines로 병합 주입
  - assets/ 로컬 분리 + 외부 이미지 자동 로컬라이즈, 정적 export + PDF export
  - 사람-퍼스트 undo + 에이전트 체크포인트 레인, 블라스트 반경 쓰기 시점 강제
  - 편집 세션 + 사용자 변경 다이제스트 + 선택 설치 hook 스니펫
  - TS 모노레포, React+Tailwind, DOM 렌더러 공유, Playwright PDF, npm+MIT 오픈소스
- assumptions: (모두 사용자 확인 완료로 승격) 없음
- blocking for PRD: 없음
- deferred to implementation:
  - 사람이 만진 요소를 에이전트가 이후 갈아엎었을 때 undo 참조 문제 (히스토리 모델 설계 시 해결)
  - 스키마 위반 deck.json(파일 직접 수정 등)의 복구 UX 세부 (검증기 + "깨진 요소" 표시 방향만 합의)
  - html-embed 내부의 토큰 강제 불가 영역 처리 세부
  - MCP 도구 목록의 정확한 시그니처
- human taste or approval:
  - 디자인 셋 3종의 시각 품질 판정 (첫인상 = 제품 품질)
  - 최종 제품 네이밍 (작업명 presentation-king 유지)
  - v1 성공 기준 최종 판정 (실제 덱 프롬프트 없이 마감)

## Evidence From Code Or Docs

- 레포는 .git만 존재하는 빈 그린필드 (2026-07-09 ls 확인)

## Documented Domain Checks

- docs inspected: 없음 (빈 레포)
- canonical terms: 디자인 셋(4층), 레이아웃 템플릿, 블라스트 반경, 사람-퍼스트 undo, 에이전트 체크포인트, 편집 세션, 사용자 변경 다이제스트, BYO-Agent, html-embed 탈출구
- glossary/code conflicts: 없음
- concrete scenarios tested: "사용자가 박스 이동 → 에이전트가 3페이지 수정 요청 받음 → 다이제스트로 사용자 변경 인지 → 선택 밖 불변" 시나리오로 용어 일관성 확인
- docs mutation: 없음
- ADR candidate: (1) source of truth = JSON 씬그래프 (2) MCP 주경로 + 파일 직접 수정 예외 경로화
- 사용자 CLAUDE.md 정합: Tailwind 선호, 디자인 토큰 우선 원칙과 일치

## Axis Closure Matrix

| Axis | Node | Status | Evidence type | PRD impact | Blocking/deferred rationale |
| --- | --- | --- | --- | --- | --- |
| Product | 문제/타겟/성공 | resolved | user | 핵심 목표와 성공 기준 확정 | |
| Scope | 편집 기능 목록 | resolved | user | v1 기능 12종 확정 | |
| Scope | non-goals | resolved | user | 애니메이션/펜/셀 편집/협업/PPTX/호스팅/데스크톱 앱 제외 | |
| UX/design | 에디터 UX 품질 | resolved | user | 핵심 품질 축으로 명시, 성공 기준이 게이트 | 셋 시각 품질은 human approval |
| UX/design | 디자인 셋 구조 | resolved | user | 3종 × 4층, 테마 전환만 | |
| Technical | 포맷/아키텍처 | resolved | user | deck.json 씬그래프, CLI+로컬 에디터, MCP 주경로 | |
| Technical | 변경 인식/undo | resolved | user | 편집 세션 + 다이제스트 + 레인 분리 | undo 엣지 케이스는 deferred |
| Verification | required proof | resolved | user | 스키마 검증기+단위, Playwright E2E, MCP 통합, 사람 검증 | |
| Risk | sensitive boundaries | resolved | none | 로컬 도구, PII/결제/프로덕션 데이터 없음. 파일 충돌만 설계 주의 | |
| Operation | 배포/런치 게이트 | resolved | user | npm+MIT 공개, 네이밍은 human decision | |
| Documented-domain | glossary | resolved | code | 빈 레포, 충돌 없음 | |

## Checkpoint History

### Checkpoint 1 (final backfill)
- after_question: Q9
- normalized_entries: Q1~Q9 전체
- axis_changes: 전 축 resolved로 마감
- misunderstanding_check: 테마 전환 범위 오해 점검 통과, 한 문장 목표 사용자 확인
- remaining_raw_entries: 0

## Audit History

### Audit 1
- type: final-auditor
- auditor_agent_id: a7ecfba7635083399
- result: pass
- ambiguity: 프로세스 토폴로지/쓰기 중재(에디터-MCP 서버 관계, 에디터 꺼진 상태의 apply_ops, 동시 편집 중재), 선택 없는 전체 생성 시 블라스트 반경 규칙, 편집 세션 종료 경계, "토큰 범위 스타일 변경" 문구 해석, 가이드 파일 위치, 성능 봉투(요소/덱 크기 상한)
- highest-risk assumption: Q8 배치 확인이 이질적 5건을 한 번에 승인 (특히 기술 스택, Playwright PDF는 대안 논의 없이 굳어짐)
- final-blocking-question: n/a
- handoff impact: non-goal 목록을 단일 정본으로 통합, 동시성/토폴로지를 PRD의 명시적 설계 결정 항목으로 이관, human approval 게이트 3종 보존

