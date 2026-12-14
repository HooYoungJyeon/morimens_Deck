# 덱 가이드 작성법 (1쪽)

가이드 1벌 = `data/guides/<id>.json` 파일 1개. 스키마는 `lib/schema/guide.ts`(`DeckGuideSchema`), 문구 규칙은 `lib/guides/lint.ts`에 있다. 고친 뒤에는 항상 다음을 돌린다.

```bash
npm run validate:guides   # 스키마 + 참조 + 린트 7종. 실패하면 줄마다 [규칙] 경로: 이유
```

## 파일 구조

| 필드 | 내용 | 규칙 |
| --- | --- | --- |
| `$meta` | `source`, `license`, `retrievedAt`, `transformNote` | 데이터 파일 공통 헤더(PRD 10.2) |
| `id` | 파일 이름과 같게 | 소문자·숫자·하이픈 |
| `stageIds`, `bossId` | `data/catalog/stages.json`, `data/monsters/*.json`의 id | 없는 id면 `[REF]` |
| `deck` | 4인·명륜(최대 2)·비밀계약·승리 플랜·이유 칩·확신도·근거·출처 | 엔진 출력(`DeckCandidate`)과 같은 모양, 점수 제외 |
| `identity`, `roleNotes`, `gearNotes`, `checklist` | 짧은 문장 + `evidence` | 등급 없는 문장은 스키마가 거부 |
| `playCards` | 턴 카드. 오프닝 3 + 정점 1 + 마무리 1 | 아래 표 |
| `crisisCards` | 위기 카드 2~5장 | 증상 20자, 행동 20자 |
| `openQuestions` | 검수가 필요한 빈칸 | 숨기지 말고 적는다 |

## 턴 카드 1장 추가하기

```json
{
  "id": "a6",
  "turn": "5",
  "phase": "develop",
  "cue": "토납지보 의도",
  "action": "방어막 카드 사용",
  "why": "타수 많은 턴",
  "fallback": "의도 다르면 딜",
  "evidence": "theory",
  "sourceIds": ["src-infokr-boss", "src-own-rule"]
}
```

| 칸 | 예산 | 쓰는 법 |
| --- | --- | --- |
| `cue` | 20자 | 화면에서 바로 보이는 것만: 턴 수, 적 의도, 보스 HP %, 스택 수. `% 저항`·`DPS`·`기대값`·`확률` 금지(R3) |
| `action` | 20자 | 누가 무엇을 **하나만**. `하고`·`한 뒤`·`그리고`·`, `·`→`·`+`·`/`·`상황에 따라` 금지(R2) |
| `why` | 12자 | 태그형. 문장 금지 |
| `fallback` | 20자 | cue가 다를 때 대신 할 것 |
| `avoid` | 20자 | 이 턴 금지 행동 1개 |
| `evidence` | 필수 | `verified` 내 기록 / `reference` 공개 집계 / `theory` 규칙·이론(R7) |
| `sourceIds` | 1개 이상 | `deck.sources`에 있는 id |

전체 공통: `최적`·`정답`·`승률`·`무조건`·`100%`는 어디에도 쓰지 않는다(R5). 1·2턴 카드는 반드시 있다(R6). 이유 칩은 정확히 3개, 각 12자(R4).

## 포세는 아직 비워 둔다

- `deck.posseId`는 선택 항목이고, 지금 가이드 2벌은 비워 두었다(이슈 #2 범위 밖).
- 이유: Info.kr `data/`에는 포세 자료가 없고(`relic_catalog.json`은 조사 작전 유골이라 다른 것), 포세 목록은 SKeyDB 쪽 데이터가 필요하다.
- 채우려면: ① 포세 목록의 출처·라이선스 확인 ② `data/catalog/posses.json`과 `PosseSchema` 추가 ③ `refIssues`에 `posseId` 참조 검사 추가 ④ 가이드의 `gearNotes`에 선정 이유와 근거 등급을 적는다.

## 근거 등급 고르는 법

- 직접 깨 보고 확인했으면 `verified`. 지금 샘플에는 없다.
- Info.kr 집계·세팅 정리처럼 남의 실제 기록·정리에서 왔으면 `reference`. 출처에 기간·건수를 적는다.
- 보스 기믹과 스킬 설명을 읽고 세운 규칙이면 `theory`. 지금 턴 카드는 전부 이 등급이다.

## 점검 결과 (이 문서만 보고 카드 1장 추가)

위 예시 카드를 `mountain-parasite-tulu.json`의 `playCards`에 넣고 `npm run validate:guides`를 돌리면 통과한다. `action`을 `방어막 쓰고 딜`로 바꾸면 `[R2]`, `cue`를 21자로 늘리면 `[R1]`, `sourceIds`에 없는 id를 넣으면 `[REF]`로 실패하는 것을 확인했다.
