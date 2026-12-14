# ADR-001 기술 스택·기록 저장 위치·배포 대상

- **상태**: 채택
- **날짜**: 2026-12-14
- **결정자**: 소유자(@HooYoungJyeon)
- **관련**: 이슈 #1, PRD 15장 D1·D5, 7.1(저장 위치 원칙)

## 결정

| 항목 | 선택 |
| --- | --- |
| 프레임워크 | **Next.js 16 (App Router) + TypeScript** (`strict`, `noUncheckedIndexedAccess`) |
| 기록 저장 위치(1차) | **브라우저 로컬 저장**(localStorage, 필요 시 IndexedDB). 서버·저장소에 개인 기록을 두지 않음 |
| 배포 | **Vercel** (`main` 머지 시 배포, PR마다 미리보기) |
| 품질 도구 | ESLint 9(`eslint-config-next` + `eslint-config-prettier`), Prettier 3, Vitest |
| CI | GitHub Actions: lint → typecheck → format:check → test → build |
| Node | 22 LTS (`.nvmrc`) |

## 근거

- **이전 프로젝트 경험 재사용**: `morimens-kr-team-builder`를 Next.js + Vercel로 운영해 봤다. 배포·미리보기 흐름을 그대로 쓸 수 있다.
- **서버 API 여지**: M4(유사 기록 매칭)에서 익명 집계를 하게 되면 같은 앱 안에 Route Handler로 붙일 수 있다. 정적 사이트로 시작하면 이때 별도 서버가 필요하다.
- **덱 가이드는 대부분 정적**: 가이드 페이지는 `generateStaticParams`로 정적 생성되므로, Next.js를 써도 정적 사이트와 성능·비용 차이가 거의 없다.
- **로컬 저장 우선**: PRD 7.1·10.4에 따라 개인 기록 원본은 사용자 기기에 둔다. 기본 동의 범위 `local`과 일치한다. 기기 간 동기화·집계는 M4에서 별도 결정한다(D5의 (b)·(c)).

## 버린 선택지

| 선택지 | 버린 이유 |
| --- | --- |
| Vite 정적 사이트 + GitHub Pages | 가장 단순하지만, 집계 API가 필요해지는 시점에 별도 백엔드를 새로 세워야 한다 |
| Astro | 문서 중심에는 좋지만, 기록 입력·유사 사례 비교처럼 상호작용 화면이 늘면 island 분리가 번거롭다 |
| 개인 DB / 익명 집계 서버(1차) | 동의·익명화 설계(이슈 #3) 전에 서버에 개인 기록을 두는 것은 PRD 7.1과 맞지 않는다 |

## 폴더 구조

```
app/                 화면 (App Router)
  page.tsx           덱 목록
  decks/[deckId]/    덱 가이드 상세
lib/                 도메인 로직 (UI와 분리, Vitest로 테스트)
data/sample/         커밋 가능한 가상·익명 샘플 데이터만
data/local/          개인 기록 (gitignore, 커밋 금지)
db/generated/        외부 데이터 가공 결과 (gitignore, 빌드 시 생성)
public/assets/       게임 아트 (gitignore, 빌드 시 fetch)
tests/               Vitest 테스트 (.gitignore 동작 검증 포함)
docs/                PRD, ADR
```

## 결과·후속

- 데이터 모델 확정은 이슈 #2, 유사 기록 참조는 이슈 #3에서 다룬다.
- Vercel 프로젝트 연결은 소유자 계정에서 한 번 해야 한다(저장소 Import → 기본 설정 그대로).
