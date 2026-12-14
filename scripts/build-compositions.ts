/**
 * data/aggregates/dzone-current.json → data/compositions/top.json (이슈 #14 §7.1)
 * `npm run compositions` 또는 `npm run snapshot` 마지막 단계에서 실행된다.
 * 같은 집계면 바이트가 같다(정렬·반올림 결정론 + Prettier).
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { compositionFile } from '@/lib/compositions';
import { gameData } from '@/lib/data';
import { CompositionFileSchema } from '@/lib/schema';

export function writeCompositions(root = process.cwd()): string {
  const file = CompositionFileSchema.parse(compositionFile(gameData()));
  const out = path.join(root, 'data', 'compositions', 'top.json');
  writeFileSync(out, JSON.stringify(file, null, 2) + '\n');
  execFileSync('npx', ['prettier', '--write', out], { stdio: 'ignore' });
  const first = file.items[0];
  console.log(
    `조합 ${file.items.length}개 → ${path.relative(root, out)} (1위 ${first?.key} ${first?.clears}회 ${first?.sharePct}% ${first?.bucketsCovered}/${first?.bucketTotal})`,
  );
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  writeCompositions();
}
