/**
 * npm run validate:guides
 * data/ 아래 카탈로그·보스 패턴·덱 가이드를 스키마 + 참조 + 문구 린트(PRD 6.4 규칙 1~7)로 검사한다.
 * 문제가 하나라도 있으면 exit 1.
 */
import path from 'node:path';
import { validateAll } from '../lib/guides/load';

const { reports } = validateAll();
let total = 0;
for (const report of reports) {
  const rel = path.relative(process.cwd(), report.file);
  if (report.issues.length === 0) {
    console.log(`✓ ${rel}`);
    continue;
  }
  total += report.issues.length;
  console.log(`✗ ${rel}`);
  for (const issue of report.issues)
    console.log(`  [${issue.rule}] ${issue.path}: ${issue.message}`);
}
console.log(total === 0 ? `\n통과: 파일 ${reports.length}개` : `\n실패: 문제 ${total}개`);
process.exit(total === 0 ? 0 : 1);
