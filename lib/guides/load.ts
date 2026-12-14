import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { GUIDE_FILES } from '@/lib/data';
import {
  AggregateSnapshotSchema,
  AwakenerSchema,
  CardSchema,
  CovenantSetSchema,
  DeckGuideSchema,
  MonsterFileSchema,
  StageSchema,
  WheelSchema,
  dataFile,
  type DeckGuide,
} from '@/lib/schema';
import { BUDGET, answerText, cheatsheetLines } from './format';
import { charLength, lintGuide, lintMissingEvidence, type LintIssue } from './lint';

export const DATA_DIR = path.join(process.cwd(), 'data');

export interface FileReport {
  file: string;
  issues: (LintIssue | { rule: 'SCHEMA' | 'REF' | 'BUDGET'; path: string; message: string })[];
}

function readJson(file: string): unknown {
  return JSON.parse(readFileSync(file, 'utf8'));
}

function jsonFiles(dir: string): string[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => path.join(dir, f));
}

function schemaIssues(error: z.ZodError): FileReport['issues'] {
  return error.issues.map((i) => ({
    rule: 'SCHEMA' as const,
    path: i.path.join('.'),
    message: i.message,
  }));
}

const CATALOG = {
  awakeners: dataFile(AwakenerSchema),
  wheels: dataFile(WheelSchema),
  covenants: dataFile(CovenantSetSchema),
  stages: dataFile(StageSchema),
  cards: dataFile(CardSchema),
};

export interface Catalog {
  awakeners: Map<string, z.infer<typeof AwakenerSchema>>;
  wheels: Map<string, z.infer<typeof WheelSchema>>;
  covenants: Map<string, z.infer<typeof CovenantSetSchema>>;
  stages: Map<string, z.infer<typeof StageSchema>>;
  cards: Map<string, z.infer<typeof CardSchema>>;
  monsters: Map<string, z.infer<typeof MonsterFileSchema>['pattern']>;
}

/** 카탈로그·보스·가이드를 모두 읽고 스키마 + 참조 + 린트를 검사한다. */
export function validateAll(dataDir = DATA_DIR): {
  reports: FileReport[];
  guides: DeckGuide[];
  catalog: Catalog;
} {
  const reports: FileReport[] = [];
  const catalog: Catalog = {
    awakeners: new Map(),
    wheels: new Map(),
    covenants: new Map(),
    stages: new Map(),
    cards: new Map(),
    monsters: new Map(),
  };

  for (const [name, schema] of Object.entries(CATALOG)) {
    const file = path.join(dataDir, 'catalog', `${name}.json`);
    const parsed = schema.safeParse(readJson(file));
    if (!parsed.success) {
      reports.push({ file, issues: schemaIssues(parsed.error) });
      continue;
    }
    const map = catalog[name as keyof typeof CATALOG] as Map<string, { id: string }>;
    for (const item of parsed.data.items) map.set(item.id, item);
    reports.push({ file, issues: [] });
  }
  reports.find((r) => r.file.endsWith('cards.json'))?.issues.push(...cardIssues(catalog));

  for (const file of jsonFiles(path.join(dataDir, 'aggregates'))) {
    const parsed = AggregateSnapshotSchema.safeParse(readJson(file));
    reports.push({
      file,
      issues: parsed.success ? aggregateIssues(parsed.data, catalog) : schemaIssues(parsed.error),
    });
  }

  for (const file of jsonFiles(path.join(dataDir, 'monsters'))) {
    const parsed = MonsterFileSchema.safeParse(readJson(file));
    if (!parsed.success) {
      reports.push({ file, issues: schemaIssues(parsed.error) });
      continue;
    }
    catalog.monsters.set(parsed.data.pattern.id, parsed.data.pattern);
    reports.push({ file, issues: [] });
  }

  const guides: DeckGuide[] = [];
  for (const file of jsonFiles(path.join(dataDir, 'guides'))) {
    const raw = readJson(file);
    const missing = lintMissingEvidence(raw);
    const parsed = DeckGuideSchema.safeParse(raw);
    if (!parsed.success) {
      const schema = schemaIssues(parsed.error).filter(
        (i) => !(missing.length > 0 && i.path.endsWith('evidence')),
      );
      reports.push({ file, issues: [...missing, ...schema] });
      continue;
    }
    const guide = parsed.data;
    const issues: FileReport['issues'] = [
      ...missing,
      ...lintGuide(guide),
      ...refIssues(guide, catalog),
      ...budgetIssues(guide, catalog),
    ];
    if (!(guide.id in GUIDE_FILES)) {
      issues.push({
        rule: 'REF',
        path: 'id',
        message: 'lib/data/index.ts의 GUIDE_FILES에 등록되지 않았습니다',
      });
    }
    if (path.basename(file, '.json') !== guide.id) {
      issues.push({ rule: 'REF', path: 'id', message: `파일 이름과 id가 다릅니다(${guide.id})` });
    }
    reports.push({ file, issues });
    guides.push(guide);
  }

  return { reports, guides, catalog };
}

/** 가이드가 가리키는 id가 카탈로그·출처에 실제로 있는지 */
export function refIssues(guide: DeckGuide, catalog: Catalog): FileReport['issues'] {
  const issues: FileReport['issues'] = [];
  const miss = (p: string, kind: string, id: string) =>
    issues.push({ rule: 'REF', path: p, message: `${kind} "${id}"가 카탈로그에 없습니다` });

  guide.stageIds.forEach(
    (id, i) => catalog.stages.has(id) || miss(`stageIds[${i}]`, '스테이지', id),
  );
  if (!catalog.monsters.has(guide.bossId)) miss('bossId', '보스', guide.bossId);

  guide.deck.members.forEach((m, i) => {
    const p = `deck.members[${i}]`;
    if (!catalog.awakeners.has(m.awakenerId)) miss(`${p}.awakenerId`, '각성체', m.awakenerId);
    if (m.wheelIds.length === 0) {
      issues.push({
        rule: 'REF',
        path: `${p}.wheelIds`,
        message: '가이드 덱 멤버에는 명륜이 1개 이상 필요합니다',
      });
    }
    for (const id of [...m.wheelIds, ...(m.altWheelIds ?? [])]) {
      if (!catalog.wheels.has(id)) miss(`${p}.wheelIds`, '명륜', id);
    }
    if (m.covenantSetId && !catalog.covenants.has(m.covenantSetId)) {
      miss(`${p}.covenantSetId`, '비밀계약', m.covenantSetId);
    }
    for (const id of m.altIds ?? [])
      if (!catalog.awakeners.has(id)) miss(`${p}.altIds`, '각성체', id);
  });

  const ids = guide.deck.members.map((m) => m.awakenerId);
  if (new Set(ids).size !== ids.length) {
    issues.push({
      rule: 'REF',
      path: 'deck.members',
      message: '같은 각성체가 두 번 들어 있습니다',
    });
  }
  const wheels = guide.deck.members.flatMap((m) => m.wheelIds);
  if (new Set(wheels).size !== wheels.length) {
    issues.push({
      rule: 'REF',
      path: 'deck.members',
      message: '같은 명륜을 두 명이 끼고 있습니다',
    });
  }

  guide.roleNotes.forEach((n, i) => {
    if (!ids.includes(n.awakenerId)) {
      issues.push({
        rule: 'REF',
        path: `roleNotes[${i}]`,
        message: `덱에 없는 각성체 "${n.awakenerId}"`,
      });
    }
    if (guide.roleNotes.findIndex((x) => x.awakenerId === n.awakenerId) !== i) {
      issues.push({
        rule: 'REF',
        path: `roleNotes[${i}]`,
        message: `"${n.awakenerId}" 역할 설명이 두 번 있습니다`,
      });
    }
  });
  for (const id of ids) {
    if (!guide.roleNotes.some((n) => n.awakenerId === id)) {
      issues.push({
        rule: 'REF',
        path: 'roleNotes',
        message: `덱 멤버 "${id}"의 역할 설명이 없습니다`,
      });
    }
  }

  const sourceIds = new Set(guide.deck.sources.map((s) => s.id));
  const cited: [string, string[] | undefined][] = [
    ...guide.playCards.map((c, i): [string, string[] | undefined] => [
      `playCards[${i}]`,
      c.sourceIds,
    ]),
    ...guide.crisisCards.map((c, i): [string, string[] | undefined] => [
      `crisisCards[${i}]`,
      c.sourceIds,
    ]),
    ...[...guide.identity, ...guide.roleNotes, ...guide.gearNotes, ...guide.checklist].map(
      (t, i): [string, string[] | undefined] => [`text[${i}]`, t.sourceIds],
    ),
  ];
  for (const [p, list] of cited) {
    for (const id of list ?? []) {
      if (!sourceIds.has(id))
        issues.push({ rule: 'REF', path: p, message: `출처 "${id}"가 deck.sources에 없습니다` });
    }
  }
  // 근거 추적(PRD 13): 모든 카드는 출처를 1개 이상 가리킨다
  guide.playCards.forEach((c, i) => {
    if (!c.sourceIds?.length) {
      issues.push({
        rule: 'REF',
        path: `playCards[${i}].sourceIds`,
        message: '카드에 출처가 없습니다',
      });
    }
  });
  return issues;
}

function aggregateIssues(
  snapshot: z.infer<typeof AggregateSnapshotSchema>,
  catalog: Catalog,
): FileReport['issues'] {
  const issues: FileReport['issues'] = [];
  snapshot.buckets.forEach((b, i) => {
    for (const p of b.parties) {
      for (const id of p.members) {
        if (!catalog.awakeners.has(id)) {
          issues.push({
            rule: 'REF',
            path: `buckets[${i}]`,
            message: `각성체 "${id}"가 카탈로그에 없습니다`,
          });
        }
      }
    }
  });
  return issues;
}

/** 카드 주인이 카탈로그에 있는지 */
export function cardIssues(catalog: Catalog): FileReport['issues'] {
  const issues: FileReport['issues'] = [];
  for (const card of catalog.cards.values()) {
    if (!catalog.awakeners.has(card.ownerId)) {
      issues.push({
        rule: 'REF',
        path: card.id,
        message: `카드 주인 "${card.ownerId}"가 카탈로그에 없습니다`,
      });
    }
  }
  return issues;
}

/** 글자 예산 (PRD 9.1): ① 3초 120자, ② 치트시트 250자 */
export function budgetIssues(guide: DeckGuide, catalog: Catalog): FileReport['issues'] {
  const issues: FileReport['issues'] = [];
  const names = guide.deck.members.map(
    (m) => catalog.awakeners.get(m.awakenerId)?.nameKo ?? m.awakenerId,
  );
  const answer = charLength(answerText(names, guide.deck));
  if (answer > BUDGET.answer) {
    issues.push({
      rule: 'BUDGET',
      path: 'deck',
      message: `3초 화면 ${answer}자 — ${BUDGET.answer}자 이하로`,
    });
  }
  const cheat = charLength(cheatsheetLines(guide).join('\n'));
  if (cheat > BUDGET.cheatsheet) {
    issues.push({
      rule: 'BUDGET',
      path: 'playCards',
      message: `치트시트 ${cheat}자 — ${BUDGET.cheatsheet}자 이하로`,
    });
  }
  return issues;
}
