/** 턴 표기: 1 → "1턴", "4~6" → "4턴~6턴", "7~" → "7턴~" */
export function turnLabel(turn: number | string): string {
  const [start, end] = String(turn).split('~');
  if (end === undefined) return `${start}턴`;
  return end === '' ? `${start}턴~` : `${start}턴~${end}턴`;
}
