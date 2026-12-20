// 필수 업데이트 버전 비교(`compare-versions`, `features/app-status/hooks/use-update-required.ts`).
// 이전 직접 구현(점 구분 숫자 비교, 빠진 자리는 0)과 x.y.z 결과의 부호가 같은지 확인한다.
import { compareVersions, validate } from 'compare-versions';

/** 이전 구현(2026-12-07 교체 전 `model/update.ts`). */
function legacyCompare(a: string, b: string): number {
  const left = a.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const right = b.split('.').map((part) => Number.parseInt(part, 10) || 0);
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

test('x.y.z 비교 결과가 이전 구현과 같다', () => {
  const versions = ['0.0.1', '1.0', '1.0.0', '1.0.1', '1.2.0', '1.9.0', '1.10.0', '1.10.1', '2.0.0', '10.0.0', '1', '2'];
  const pairs = versions.flatMap((a) => versions.map((b) => [a, b] as const));
  expect(pairs.filter(([a, b]) => compareVersions(a, b) !== Math.sign(legacyCompare(a, b)))).toEqual([]);
});

// 형식이 틀린 필요 버전은 비교하지 않는다(훅은 화면을 유지).
test('형식이 틀린 버전은 validate가 거부한다', () => {
  expect(['', 'abc', '1..0', 'latest'].filter((bad) => validate(bad))).toEqual([]);
  expect(validate('1.10.0')).toBe(true);
});
