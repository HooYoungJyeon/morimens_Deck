/**
 * 빌드에 포함되는 정적 데이터. 서버·브라우저 어디서나 같은 값을 쓴다(네트워크 없음).
 * 새 가이드 파일을 추가하면 GUIDE_FILES에 등록한다(validate:guides가 빠진 파일을 잡는다).
 */
import awakenersJson from '@/data/catalog/awakeners.json';
import cardsJson from '@/data/catalog/cards.json';
import covenantsJson from '@/data/catalog/covenants.json';
import stagesJson from '@/data/catalog/stages.json';
import wheelsJson from '@/data/catalog/wheels.json';
import aggregateJson from '@/data/aggregates/dzone-current.json';
import compositionsJson from '@/data/compositions/top.json';
import parasiteJson from '@/data/monsters/mountain-parasite.json';
import guide24 from '@/data/guides/mountain-parasite-24.json';
import guideTulu from '@/data/guides/mountain-parasite-tulu.json';
import {
  AggregateSnapshotSchema,
  AwakenerSchema,
  CardSchema,
  CompositionFileSchema,
  CovenantSetSchema,
  DeckGuideSchema,
  MonsterFileSchema,
  StageSchema,
  WheelSchema,
  dataFile,
  type AggregateSnapshot,
  type Awakener,
  type Card,
  type CompositionFile,
  type CovenantSet,
  type DeckGuide,
  type MonsterPattern,
  type Stage,
  type Wheel,
} from '@/lib/schema';

export const GUIDE_FILES: Record<string, unknown> = {
  'mountain-parasite-24': guide24,
  'mountain-parasite-tulu': guideTulu,
};

const MONSTER_FILES: unknown[] = [parasiteJson];

export interface GameData {
  awakeners: Map<string, Awakener>;
  wheels: Map<string, Wheel>;
  covenants: Map<string, CovenantSet>;
  stages: Map<string, Stage>;
  cards: Map<string, Card>;
  monsters: Map<string, MonsterPattern>;
  guides: DeckGuide[];
  aggregate: AggregateSnapshot;
}

function byId<T extends { id: string }>(items: T[]): Map<string, T> {
  return new Map(items.map((item) => [item.id, item]));
}

let cached: GameData | undefined;

export function gameData(): GameData {
  if (cached) return cached;
  cached = {
    awakeners: byId(dataFile(AwakenerSchema).parse(awakenersJson).items),
    wheels: byId(dataFile(WheelSchema).parse(wheelsJson).items),
    covenants: byId(dataFile(CovenantSetSchema).parse(covenantsJson).items),
    stages: byId(dataFile(StageSchema).parse(stagesJson).items),
    cards: byId(dataFile(CardSchema).parse(cardsJson).items),
    monsters: byId(MONSTER_FILES.map((m) => MonsterFileSchema.parse(m).pattern)),
    guides: Object.values(GUIDE_FILES)
      .map((g) => DeckGuideSchema.parse(g))
      .sort((a, b) => a.id.localeCompare(b.id)),
    aggregate: AggregateSnapshotSchema.parse(aggregateJson),
  };
  return cached;
}

let cachedTop: CompositionFile | undefined;

/** 융재금구 통용 조합 Top 15 (scripts/build-compositions.ts가 생성) */
export function topCompositions(): CompositionFile {
  cachedTop ??= CompositionFileSchema.parse(compositionsJson);
  return cachedTop;
}
