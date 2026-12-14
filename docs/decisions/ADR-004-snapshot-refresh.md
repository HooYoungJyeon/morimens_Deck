# ADR-004 집계 스냅샷 자동 갱신

- **상태**: 채택
- **날짜**: 2026-12-14
- **결정자**: Claude Code (ADR-002 위임)
- **관련**: PRD M6, ADR-003 #1

## 결정

- `.github/workflows/snapshot.yml`이 매주 월요일 03:00 KST와 수동 실행 때 Info.kr 공개 저장소를 `--depth 1`로 받아 `npm run snapshot`을 돌린다.
- 바뀐 것이 있으면 `validate:guides`·`npm test`·`npm run build`를 통과한 경우에만 `data/snapshot-<Info.kr 커밋>` 브랜치로 PR을 연다. **main에 직접 커밋하지 않는다.** 리뷰(Pickle) 확인 후 Claude Code가 머지한다(ADR-002).
- 스냅샷 `retrievedAt`은 실행일이 아니라 **Info.kr 커밋 날짜**다. 원본이 같으면 결과 파일이 바이트 단위로 같아 빈 PR이 생기지 않는다. 출력은 저장소 Prettier 포맷으로 맞춘다.
- 화면(`/plan`)에 집계 시즌·기간·건수·스냅샷 날짜를 항상 표시한다.

## 버린 선택지

| 선택지 | 버린 이유 |
| --- | --- |
| 매일 갱신 | Info.kr 집계도 시즌 단위로 쌓이고, 매일 PR은 리뷰 부담만 늘린다 |
| 테스트 통과 시 main 직접 커밋 | 데이터 변경 PR에 출처를 남기고 리뷰를 거치는 규칙(PRD 10.2)과 맞지 않는다 |
| 런타임에 Info.kr API 호출 | 대량 호출 금지, 빌드 시 스냅샷만 쓰는 원칙(이슈 #3) |

## 소유자 확인이 필요한 것

- GitHub이 기본값으로 Actions의 PR 생성을 막는다. 저장소 **Settings → Actions → General → Workflow permissions**에서 "Allow GitHub Actions to create and approve pull requests"를 켜야 자동 PR이 열린다. 꺼져 있으면 워크플로가 브랜치만 올리고 요약에 안내를 남긴다.
- Actions가 연 PR에는 CI가 자동으로 돌지 않는다(GITHUB_TOKEN 제약). Claude Code가 머지 전에 로컬에서 같은 검사를 다시 돌린다.
