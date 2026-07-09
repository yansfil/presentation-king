# Verify Run Report — 에디터 인터랙션 버그 제보 검증

- Run: .hoyeon/verify/runs/2026-07-09-170414
- Verdict: **fail** (blocking 없음, major 3건)

## Commands
- pnpm lint: pass
- pnpm typecheck: pass
- pnpm test (unit 48): pass

## Simulations (하나씩 수행)
- PASS S1: Delete key removes selected element immediately — dom gone after 120ms=true, after 720ms=true, api removed=true
- FAIL S2: Inline edit: original rendered text must be hidden while editing — editor=true, underlying rendered text still visible=true (visible => double text overlap)
- FAIL S3: Clearing all text inside inline editor should not show stale text underneath — stale underlying text visible while cleared=true, committed text after blur="\n"
- PASS S4: Commit then re-edit initializes editor with committed text — t1="첫번째 수정", editorInit="첫번째 수정", t2="두번째 수정"
- PASS S5: Enter creates newline and commits as \n — text="라인1\n라인2"
- PASS S6: Drag commits accurate position without visible jump-back after mouseup — final=(300,460) expected≈(300,460); xRightAfterDrop=300.0 (old=100, jumpBack=false)
- FAIL S7: 10 rapid ArrowRight presses net exactly +10px — x 300 -> 309 (expected 310)
- FAIL S8: Click another element right after a drag selects it; drag still committed — selection on el-third=true, boxX 309->380 (expected ≈369)
- PASS S9: Palette-added text can be edited immediately via double-click — editing=true, text="바로 편집"
- PASS S10: Switching slides mid-edit commits the typed text (blur commit) — text="슬라이드 전환 커밋 테스트"
- PASS S11: Marquee multi-select then group drag moves all selected together — selected=3, title y 200->231, third y 430->461
- PASS S12: Cmd+Z reverts an inline text commit in one step — before="슬라이드 전환 커밋 테스트", afterUndo="슬라이드 전환 커밋 테스트"
- PASS S13: Click on overlap selects the topmost element — topmost=el-third, selected=true
- PASS S14: Double-click on empty canvas leaves no stuck marquee/editor — marquee=false, editor=false

S8 FAIL은 스크립트 좌표 변환 오탐(제품 정상). 상세는 findings.json.

## Findings
1. [major] F1 인라인 편집 중 원본 텍스트 미숨김 → 이중/스테일 텍스트 (제보 1·2 재현, S2/S3 스크린샷)
2. [major] F2 전체 삭제 커밋 시 "\n" 저장 (S3)
3. [major] F3 화살표 연타 스텝 유실 10→9 (S7, stale 좌표 race)
4. [test-gap] F4 편집 중 시각 상태 E2E 부재

## 정상 확인된 것들
- Delete 즉시 반영(S1), 커밋/재편집 초기화(S4), Enter 멀티라인(S5), 드래그 정확도/점프백 없음(S6),
  드래그 직후 클릭(S8, 오탐 정정 후), 팔레트 추가 즉시 편집(S9), 슬라이드 전환 중 커밋(S10),
  그룹 드래그(S11), 텍스트 커밋 undo 1스텝(S12), 겹침 최상위 선택(S13), 빈 캔버스 더블클릭(S14), 콘솔 에러 0
