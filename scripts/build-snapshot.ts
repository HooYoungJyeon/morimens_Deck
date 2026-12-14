/**
 * npm run snapshot -- <Morimens.Info.kr 로컬 체크아웃 경로>
 *
 * Info.kr 공개 데이터(CC BY-NC-SA 4.0)에서 이 프로젝트가 쓰는 스냅샷을 만든다. 빌드·런타임에는
 * 네트워크를 쓰지 않고, 이 스크립트로 만든 파일만 읽는다(PRD 7, 이슈 #3 "빌드 시 스냅샷").
 *
 *   data/catalog/awakeners.json   전체 각성체 (역할·시너지는 자동 추정 + awakener-overrides.json)
 *   data/catalog/cards.json       각성체 카드 (손입력 % 어드바이저용 태그)
 *   data/catalog/stages.json      융재금구 구역×등급 스테이지 (STORY 항목은 보존)
 *   data/aggregates/dzone-current.json  융재금구 구간별 4인 조합 건수
 *
 * Info.kr 코드(PolyForm Noncommercial)는 읽거나 옮기지 않는다. data/*.json만 입력으로 쓴다.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = process.argv[2];
if (!root) {
  console.error('사용법: npm run snapshot -- <Morimens.Info.kr 체크아웃 경로>');
  process.exit(1);
}

const OUT = path.join(process.cwd(), 'data');
const read = (rel: string) => JSON.parse(readFileSync(path.join(root, 'data', rel), 'utf8'));
const write = (rel: string, value: unknown, compact = false) =>
  writeFileSync(path.join(OUT, rel), JSON.stringify(value, null, compact ? 0 : 2) + '\n');

const commit = execFileSync('git', ['-C', root, 'rev-parse', '--short', 'HEAD']).toString().trim();
// 취득일 = Info.kr 커밋 날짜. 원본이 그대로면 다시 돌려도 파일이 바뀌지 않는다(자동 갱신 PR이 헛돌지 않게)
const today = execFileSync('git', ['-C', root, 'log', '-1', '--format=%cs']).toString().trim();
const SOURCE = `Morimens.Info.kr data/ (https://github.com/Morimenz-kr/Morimens.Info.kr, commit ${commit})`;
const meta = (transformNote: string) => ({
  source: SOURCE,
  license: 'CC BY-NC-SA 4.0',
  retrievedAt: today,
  transformNote,
});

interface ManifestEntry {
  id: string;
  name: string;
  relems: string;
  class: string;
  grade: string;
  client_id: number;
}

const manifest: ManifestEntry[] = read('character_manifest.json');
const rules: { character_tags: Record<string, string[]>; exclusive_groups: string[][] } = read(
  'party_builder_rules.json',
);
const wheelList: { english_name: string; owner_character_ids?: string[] }[] =
  read('wheel_list.json');
const effects: Record<string, { skills: Skill[] }> = read('character_effects.json');
const overrides: Record<string, { roles: string[]; synergyTags: string[] }> = JSON.parse(
  readFileSync(path.join(OUT, 'catalog', 'awakener-overrides.json'), 'utf8'),
).items;

// ---------- 각성체 ----------

/** Info.kr 파티 빌더 태그(한국어) → 이 프로젝트 시너지 키 */
const TAG_KEY: Record<string, string> = {
  '허약/약화': 'weaken',
  취약: 'vulnerable',
  광기부여: 'madness_give',
  드로우: 'draw',
  힐: 'heal',
  '영구 힘 추가': 'strength',
  '힘 감소': 'strength_down',
  '힘 강탈': 'strength_steal',
  경계: 'guard',
  중독: 'poison',
  출혈: 'bleed',
  반격: 'counter',
  '석화/기절': 'control',
  '배아 추가': 'embryo',
  '스칼렛 용광로 축적': 'scarlet_furnace',
  '크리티컬 확률 증가': 'crit',
  '크리티컬 피해 증가': 'crit',
  '취약/허약/손상 면역': 'debuff_immune',
  '죽음 저항 추가': 'death_resist',
  희생: 'sacrifice',
  부식: 'corrosion',
  추격: 'pursuit',
  '산출력 획득': 'energy',
};

function synergyOf(id: string): string[] {
  const tags = new Set<string>();
  for (const [tag, ids] of Object.entries(rules.character_tags)) {
    if (!ids.includes(id)) continue;
    if (TAG_KEY[tag]) tags.add(TAG_KEY[tag]);
    else if (tag.endsWith('제거')) tags.add('cleanse');
  }
  return [...tags].sort();
}

const CLASS_ROLE: Record<string, string> = {
  assault: 'main_dps',
  warden: 'tank',
  chorus: 'buffer',
};

function rolesOf(cls: string, synergy: string[]): string[] {
  const roles = [CLASS_ROLE[cls] ?? 'utility'];
  if (synergy.includes('heal')) roles.push('healer');
  if (synergy.includes('vulnerable') || synergy.includes('weaken')) roles.push('debuffer');
  if (synergy.includes('madness_give')) roles.push('madness_battery');
  if (synergy.includes('draw') || synergy.includes('energy')) roles.push('utility');
  return [...new Set(roles)];
}

const REALM: Record<string, string> = {
  chaos: 'CHAOS',
  aequor: 'AEQUOR',
  ultra: 'ULTRA',
  caro: 'CARO',
};
const exclusive = new Map<string, string>();
rules.exclusive_groups.forEach((group) =>
  group.forEach((id) => exclusive.set(id, group.join('+'))),
);

const awakeners = manifest
  .map((m) => {
    const synergy = synergyOf(m.id);
    const o = overrides[m.id];
    const entry: Record<string, unknown> = {
      id: m.id,
      nameKo: m.id === '24' ? '「24」' : m.name.replace(/[「」]/g, ''),
      realm: REALM[m.relems],
      rarity: m.grade.toUpperCase(),
      clientId: m.client_id,
      roles: o?.roles ?? rolesOf(m.class, synergy),
      synergyTags: [...new Set([...(o?.synergyTags ?? []), ...synergy])].sort(),
      viabilityFloor: 'E0',
      breakpoints: [],
      signatureWheelIds: wheelList
        .filter((w) => w.owner_character_ids?.includes(m.id))
        .map((w) => w.english_name)
        .sort(),
      rolesAuto: !o,
    };
    if (exclusive.has(m.id)) entry.exclusiveGroup = exclusive.get(m.id);
    return entry;
  })
  .sort((a, b) => String(a.id).localeCompare(String(b.id)));

write('catalog/awakeners.json', {
  $meta: meta(
    'character_manifest.json(id·이름·영역·등급·client id), party_builder_rules.json(시너지 태그·동시 편성 불가), wheel_list.json(전용 명륜)을 골라 옮김(변경됨). roles는 class와 태그로 자동 추정(rolesAuto=true), awakener-overrides.json에 있는 각성체만 손검수 값. viabilityFloor·breakpoints는 미검수 기본값(E0/빈 값).',
  ),
  items: awakeners,
});

// ---------- 카드 ----------

interface Skill {
  type: string;
  name: string;
  cost?: { type: string; value: number | string | null };
  effect?: string;
  variants?: { name: string; cost?: { value: number | string | null }; effect?: string }[];
}

const KIND: Record<string, string> = {
  명령: 'command',
  '영지 각성': 'exalt',
  '광기 폭발': 'burst',
};

/** 효과 문장의 키워드로 붙이는 카드 태그. 수치는 옮기지 않는다. */
function cardTags(text: string, name: string): string[] {
  const tags = new Set<string>();
  if (/피해/.test(text) && !/피해가 .*증가|피해 .*증가한다/.test(text.split('.')[0] ?? ''))
    tags.add('attack');
  if (/[2-9]회|여러 번|반복/.test(text)) tags.add('multi_hit');
  if (/방어막|방패|장벽/.test(text)) tags.add('shield');
  if (/힘 ?을? .*획득|힘을 공격력|임시 힘|크리티컬 .*증가/.test(text)) tags.add('buff');
  if (/광기/.test(text)) tags.add('madness');
  if (/드로우|뽑는다|뽑고/.test(text)) tags.add('draw');
  if (/산출력 ?\d* ?(을|를)? ?획득|산출력 \d+을 획득/.test(text)) tags.add('energy');
  if (/취약|허약|힘이 .*감소|힘 감소/.test(text)) tags.add('debuff');
  if (/회복|치유/.test(text)) tags.add('heal');
  if (/관통/.test(text)) tags.add('pierce');
  if (/모든 적/.test(text)) tags.add('aoe');
  if (/해제|정화/.test(text)) tags.add('cleanse');
  if (name === '타격') tags.add('attack');
  if (name === '방어') tags.add('shield');
  return [...tags].sort();
}

const cardOverrides: Record<string, string[]> = JSON.parse(
  readFileSync(path.join(OUT, 'catalog', 'card-overrides.json'), 'utf8'),
).items;

const cards: Record<string, unknown>[] = [];
for (const m of manifest) {
  const skills = effects[m.id]?.skills ?? [];
  skills.forEach((s, i) => {
    const v = s.variants?.[0];
    const text = s.effect ?? v?.effect ?? '';
    const costValue = s.cost?.value ?? v?.cost?.value ?? null;
    const kind = KIND[s.type] ?? 'command';
    const id = `${m.id}-c${i + 1}`;
    cards.push({
      id,
      ownerId: m.id,
      nameKo: s.name,
      kind,
      cost:
        kind === 'burst'
          ? null
          : typeof costValue === 'number'
            ? costValue
            : costValue === 'X'
              ? 'X'
              : null,
      tags: cardOverrides[id] ?? cardTags(text, s.name),
      tagsAuto: !cardOverrides[id],
    });
  });
}
write('catalog/cards.json', {
  $meta: meta(
    'character_effects.json의 스킬 이름·종류·비용을 옮기고, 효과 문장의 키워드로 태그를 자동으로 붙임(변경됨). 효과 원문·수치는 옮기지 않음.',
  ),
  items: cards,
});

// ---------- 집계 + 융재금구 스테이지 ----------

interface UsageStage {
  wave: number;
  difficulty: string;
  recordCount: number;
  awakeners: { tid: number; count: number }[];
  parties: { awakeners: { tid: number }[]; count: number }[];
}
const usage: {
  fetchedAt: number;
  data: { period: number; since: number; recordCount: number; stages: UsageStage[] };
} = read('dzone_usage_current.json');
const byTid = new Map(manifest.map((m) => [m.client_id, m.id]));
const idOf = (tid: number) => {
  const id = byTid.get(tid);
  if (!id) throw new Error(`manifest에 없는 각성체 tid ${tid}`);
  return id;
};
const kstDate = (sec: number) => new Date((sec + 9 * 3600) * 1000).toISOString().slice(0, 10);

const buckets = usage.data.stages
  .map((s) => ({
    wave: s.wave,
    grade: s.difficulty,
    recordCount: s.recordCount,
    awakeners: s.awakeners
      .map((a) => ({ id: idOf(a.tid), count: a.count }))
      .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id)),
    parties: s.parties
      .map((p) => ({ members: p.awakeners.map((a) => idOf(a.tid)).sort(), count: p.count }))
      .sort((a, b) => b.count - a.count || a.members.join().localeCompare(b.members.join())),
  }))
  .sort((a, b) => a.wave - b.wave || a.grade.localeCompare(b.grade));

write(
  'aggregates/dzone-current.json',
  {
    $meta: meta(
      'dzone_usage_current.json의 구간(구역×등급)별 각성체·4인 조합 건수를 옮기고, 게임 tid를 이 프로젝트 각성체 id로 바꿈(변경됨). 원본이 구간마다 상위 100개 조합만 제공하므로 그 밖의 조합은 0건으로 보인다. 클리어 기록이며 실패는 없다.',
    ),
    period: usage.data.period,
    since: kstDate(usage.data.since),
    until: kstDate(usage.fetchedAt),
    recordCount: usage.data.recordCount,
    buckets,
  },
  true,
);

const stagesFile = JSON.parse(readFileSync(path.join(OUT, 'catalog', 'stages.json'), 'utf8'));
const kept = stagesFile.items.filter((s: { kind: string }) => s.kind !== 'DZONE');
const dzone = buckets.map((b) => ({
  id: `dzone-w${b.wave}-g${b.grade}`,
  kind: 'DZONE',
  title: `융재금구 ${b.wave}구역 ${b.grade}급`,
  wave: b.wave,
  grade: b.grade,
  difficultyLabel: `${usage.data.period}기`,
  rules: [],
  monsterIds: [],
}));
write('catalog/stages.json', {
  $meta: {
    ...stagesFile.$meta,
    transformNote:
      'STORY: story_boss_mountain_parasite.json의 difficulties에서 스테이지 이름·id·레벨을 옮김. DZONE: dzone_usage_current.json의 구간 목록에서 구역·등급만 옮김(변경됨). arc는 원본에 없어 비워 둠.',
  },
  items: [...kept, ...dzone],
});

// 저장소 포맷(Prettier)에 맞춰, 내용이 같으면 diff가 생기지 않게 한다
execFileSync(
  'npx',
  [
    'prettier',
    '--write',
    ...['awakeners', 'cards', 'stages'].map((n) => path.join(OUT, 'catalog', `${n}.json`)),
  ],
  { stdio: 'ignore' },
);

// 통용 조합 Top 15도 같은 실행에서 다시 만든다 (이슈 #14 §7.1). 새 집계를 읽도록 별도 프로세스로
execFileSync('npx', ['tsx', path.join(process.cwd(), 'scripts', 'build-compositions.ts')], {
  stdio: 'inherit',
});

console.log(
  `각성체 ${awakeners.length} · 카드 ${cards.length} · 구간 ${buckets.length} · 기록 ${usage.data.recordCount} (Info.kr ${commit})`,
);
