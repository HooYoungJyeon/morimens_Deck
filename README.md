# 망각전야 덱별 운용법 학습기 (morimens_Deck)

> **"전투 전 1분, 뭘 들고 어떻게 칠지"에 답하는 프로젝트.**
> 내 보유 로스터와 공개 실전 집계를 묶어 **1순위 덱 1개**를 골라 주고, 그 덱을 **턴별 결정 카드**(`지금 화면에 보이는 것 → 누를 행동 → 피할 실수`)로 풀어 줍니다. 전투 중에는 손패만 탭하면 카드별 **행동 비중 `%`** 를 보여 줍니다.

망각전야(Morimens)는 Qookka Games의 가챠 덱빌딩 RPG입니다. 이 저장소는 팬메이드 비공식 프로젝트이며, 게임사와 무관합니다.

---

## 왜 이 프로젝트인가

기존 팀 빌더류 도구는 **"무엇을 들고 갈까"(팀 구성)** 에서 끝납니다. 그런데 실전에서 점수를 가르는 것은 구성이 아니라 **운용**입니다.

- 같은 4인이라도 명륜·비밀계약 배분에 따라 승리 플랜이 달라집니다.
- 같은 조합이라도 1턴에 무엇을 먼저 쓰는지에 따라 전개가 갈립니다.
- 공략 글의 "좋은 조합"은 내 보유·투자도와 다르면 그대로 쓸 수 없습니다.

그래서 이 프로젝트의 목표는 팀 추천기도, 긴 공략집도 아닙니다. **전투 직전에 꺼내 보는 판단 도구**입니다.

| 구분 | 기존 방식 | 이 프로젝트 |
| --- | --- | --- |
| 질문 | "무슨 팀을 짜지?" | "지금 내 것으로 뭘 들고, 어떻게 치지?" |
| 근거 | 사람이 쓴 공략 주석, BiS 표 | **공개 실전 집계 + 손검수 규칙 + 내 로스터** |
| 산출물 | 팀 조합 한 줄, 긴 공략문 | 1순위 덱 1개 + 결정 카드 5장 + 손입력 `%` |
| 단위 | 단일 팀 / 5팀 | 덱(승리 플랜) 단위, 스테이지·등급 조건 포함 |

---

## 핵심 기능

### 1. 덱 답변 (3초)

내 로스터와 대상(스테이지·보스)을 고르면 **1순위 덱 1개**를 대안 2개와 함께 보여 줍니다. 카드에는 4인·명륜·계약·포세, 이유 칩 3개, **확신도**(`확실` / `주의` / `실험`)가 붙습니다.

### 2. 결정 카드 (30초~)

덱 하나에 대해 오프닝 3턴 + 정점 + 마무리를 **카드 5장**으로 제공합니다. 카드 한 장은 `화면에서 보이는 것(cue)` → `누를 행동(action)` → `이유(why)` → `아니면(else)` + `금지 1줄`입니다.

- **한 장 모드** — 전투 중 한 손으로 넘기는 큰 글씨
- **치트시트 모드** — 5줄로 압축
- **위기 대응** — "이 화면이면 이렇게" 증상 → 행동 → 복구

### 3. 실시간 손입력 `%` 어드바이저 (1단계)

전투 중 웹을 옆에 두고 **손패 카드와 적 의도만 탭**하면 카드별 **행동 비중 `%`** 와 1순위 1장이 나옵니다.

- `%`는 **승률이 아니라** 규칙 점수의 상대 비중입니다(화면에 고정 캡션으로 표시).
- 게임 클라이언트 무접촉·순수 웹 입력이라 제재 위험이 없습니다. 메모리 후킹·자동 클릭은 어느 단계에서도 하지 않습니다.
- 화면 인식 오버레이는 **2단계 후보**이며 1차 범위가 아닙니다(PRD 7.4, D10).

### 4. 근거와 정직성

- 집계는 사실만: "이 조합으로 6~7급 클리어 기록 812회(Info.kr, 2026-12-13 기준)". **승률도, 최적해도 아닙니다.**
- 근거 등급을 항상 함께 표시합니다 — `검증됨` / `참고` / `이론`.
- 같은 조건 표본이 3건 미만이면 수치를 표시하지 않고 "표본 부족"으로 적습니다.

### 5. 지속 개발

이 저장소는 저장소 소유자, **Claude Code**, 그리고 **Pickle**이 나눠서 계속 굴리는 것을 전제로 만들어졌습니다. 아래 협업 방식 참고.

---

## 협업 방식

| 역할 | 담당 | 하는 일 |
| --- | --- | --- |
| 방향·검수 | 저장소 소유자(@HooYoungJyeon) | 목표와 우선순위 결정, 실제 플레이 검수 |
| 구현·머지 | Claude Code | 이슈를 스펙으로 구현, PR 제출, 설계 결정은 ADR로 기록, 조건 충족 시 머지 ([ADR-002](docs/decisions/ADR-002-autonomous-merge.md)) |
| 검증·리뷰 | Pickle | PR 리뷰, 데이터 정합성·출처 표기 점검, 문서 최신성 유지, 이슈 정리 |

**흐름**

```
이슈(Issue) → 브랜치 → 구현 → PR → CI 통과 + Pickle 리뷰 반영 → Claude Code가 main 머지
```

- `main`은 항상 동작하는 상태로 유지합니다. 직접 푸시 대신 PR을 씁니다.
- PR에는 무엇을·왜 바꿨는지, 검증 방법, 데이터 출처 변경 여부를 적습니다.
- 게임 데이터·통계를 갱신한 PR은 **출처와 기준 시점**을 반드시 함께 적습니다.

---

## 저장소 원칙 (중요)

이 저장소는 다른 프로젝트를 **참고**하지만, **복제하지 않습니다.**

- **커밋 이력·기여자 기록을 가져오지 않습니다.** 원본 저장소를 그대로 clone/push 하거나, 원본 이력을 가진 상태에서 새 저장소를 만들지 않습니다. 참고 저장소는 `--depth 1` 정도로 읽기만 하고, 이 저장소에는 이 프로젝트 자체의 이력만 남깁니다.
- **출처를 밝힙니다.** 아이디어·알고리즘을 참고한 경우 README와 코드 주석에 원본과 라이선스를 적습니다.
- **데이터 라이선스를 지킵니다.** 한국어 명칭·통계 데이터는 [Morimens.Info.kr](https://github.com/Morimenz-kr/Morimens.Info.kr) (CC BY-NC-SA 4.0) 조건(출처 표기·비상업·동일조건변경허락)을 따릅니다. 같은 저장소의 **코드는 PolyForm Noncommercial 1.0.0이라 복사하지 않습니다**(데이터와 코드의 라이선스는 별개).
- **게임 아트는 재배포하지 않습니다.** 이미지·명칭 © Qookka Games. 빌드 시 받아오고 저장소에는 커밋하지 않습니다.
- **사용자 플레이 기록은 개인정보입니다.** 공개 저장소에 실제 기록 원본을 커밋하지 않고, 필요하면 익명화·집계본만 둡니다.

자세한 기준과 근거는 [`docs/PRD.md`](docs/PRD.md)의 12장을 봅니다.

---

## 문서

- [`docs/PRD.md`](docs/PRD.md) — 제품 정의(PRD v0.2), 데이터 모델 초안, 결정 카드·턴 표기 규칙, 추천 엔진, 실시간 `%` 어드바이저, 라이선스·법적 경계, 협업 규칙, 마일스톤
- [`docs/decisions/ADR-001-stack.md`](docs/decisions/ADR-001-stack.md) — 기술 스택·기록 저장 위치·배포 결정

---

## 실행 방법

필요한 것: Node.js **22.22.2 이상**(`.nvmrc`·`engines.node`, CI도 `.nvmrc` 버전으로 실행), npm.

> Node 22.13 등 그보다 낮은 버전에서는 jsdom 31.3이 끌어오는 undici가 로드 단계에서 `TypeError: Cannot read properties of undefined (reading 'bind')`로 죽어 `npm test`·`npm run check`가 실패합니다. `nvm use`로 맞춰 주세요.

```bash
git clone https://github.com/HooYoungJyeon/morimens_Deck.git
cd morimens_Deck
npm ci
npm run dev        # http://localhost:3000
```

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` / `npm start` | 프로덕션 빌드 / 실행 |
| `npm run lint` | ESLint |
| `npm run typecheck` | 라우트 타입 생성 후 `tsc --noEmit` (strict) |
| `npm run format` / `format:check` | Prettier 적용 / 검사 |
| `npm run snapshot -- <Info.kr 체크아웃>` | Info.kr 공개 데이터에서 카탈로그·카드·융재금구 집계 스냅샷을 다시 만들고, 이어서 통용 조합 Top 15(`data/compositions/top.json`)도 다시 만듦 |
| `npm run compositions` | 지금 집계 스냅샷에서 `data/compositions/top.json`만 다시 만듦 |
| `npm run validate:guides` | `data/`의 카탈로그·보스·덱 가이드를 스키마 + 참조 + 문구 린트 7종으로 검사 |
| `npm test` | Vitest (`.gitignore`가 게임 아트·개인 기록을 실제로 막는지도 검사) |
| `npm run check` | lint + typecheck + format:check + test 한 번에 |

PR과 `main` 푸시마다 GitHub Actions가 lint·typecheck·format·test·build를 돌립니다.

---

## 현재 상태

- ✅ 저장소 재개설(공개) 및 제품 정의 — **PRD v0.2**(로스터·공개 집계 기반 답 중심, 결정 카드, 손입력 `%` 어드바이저)
- ✅ 기술 스택 확정 및 스캐폴딩 — Next.js + TypeScript, 기록은 브라우저 로컬 저장, Vercel 배포 ([ADR-001](docs/decisions/ADR-001-stack.md))
- ✅ 덱 운용 가이드 데이터 모델 확정(이슈 #2) — Zod 스키마, 린트 7종, 「산의 기생충」 × 덱 2개 수직 슬라이스 ([작성법](docs/guide-authoring.md))
- ✅ 덱 추천 엔진·로스터 입력·손입력 `%` 토대(이슈 #3) — `/plan`, `/roster`, `/live` ([ADR-003](docs/decisions/ADR-003-engine.md)). 인게임 공유 코드 붙여넣기는 보류
- ✅ 턴 카드 화면(M5) — 치트시트(복사)·한 장씩(이전/다음·스와이프·방향키), 글자 예산 검사(3초 120자·치트시트 250자)
- ✅ 집계 스냅샷 자동 갱신(M6) — 매주 Info.kr 공개 데이터로 스냅샷을 다시 만들고 검증 통과 시 PR 생성, `/plan`에 집계 기간·건수 표시 ([ADR-004](docs/decisions/ADR-004-snapshot-refresh.md))
- ✅ 융재금구 통계 첫 화면·파티 조합(P2, 이슈 #14) — `/` 캐릭터 사용률·클리어 조합 점유율 2단 통계, `/compositions` 빈 슬롯 4개 즉시 매칭, `/compositions/[id]` 편성 슬롯·운영법, 좌측 사이드바 셸 ([ADR-005](docs/decisions/ADR-005-compositions.md))
- ⬜ 각성체별 Best 세팅(P1) · 조합별 운영법 카드(P3)
- ⏸ 실시간 손입력 `%` 어드바이저 (`/live`는 부가 탭으로 유지)

진행 상황은 [Issues](../../issues)에서 관리합니다.

---

## 참고 자료

- [flinlabs/morimens-team-builder](https://github.com/flinlabs/morimens-team-builder) — 팀 빌더 구조를 참고한 MIT 라이선스 프로젝트 (이 저장소는 그 이력을 포함하지 않습니다)
- [YuuLuo/spire-advisor](https://github.com/YuuLuo/spire-advisor) — 실시간 추천의 **출력 형식**(순위+비중, 접힌 상세)을 참고 (MIT)
- [Coliner-jiajie/tulu-nativity](https://github.com/Coliner-jiajie/tulu-nativity) — 규칙 시뮬레이터·파라미터화 정책 개념 참고 (라이선스 표기 없음, 코드 복사 금지)
- [Morimens.Info.kr](https://github.com/Morimenz-kr/Morimens.Info.kr) — 한국어 명칭·실전 클리어 통계 (CC BY-NC-SA 4.0)
- [SKeyDB](https://github.com/dansa/SKeyDB) — 게임 데이터 (각성체·명륜·계약·포세)
- Mythag Compendium — 커뮤니티 BiS(최적 장비) 표

망각전야와 관련 명칭·아트·콘텐츠의 권리는 Qookka Games에 있습니다. 이 프로젝트는 비공식 팬메이드이며 상업적 이용을 목적으로 하지 않습니다.
