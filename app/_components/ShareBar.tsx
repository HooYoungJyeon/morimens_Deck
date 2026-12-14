/** 점유율 막대: 1위 = 100% 상대 스케일 (D20). 실제 %는 옆 숫자로 보여 준다 */
export function ShareBar({ value, max }: { value: number; max: number }) {
  const width = max > 0 ? Math.max(1, Math.round((value / max) * 1000) / 10) : 0;
  return (
    <div className="bar" aria-hidden="true">
      <span style={{ width: `${width}%` }} />
    </div>
  );
}
