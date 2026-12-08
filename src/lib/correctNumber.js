// Which emergency number this household should have called.
// Shared so the ending screen and the saved result never disagree.
export function getCorrectNumber(household) {
  const { hasElderly, hasChildren } = household || {};
  if (hasElderly && hasChildren) return { number: '1247' };
  if (hasElderly)                return { number: '1220' };
  if (hasChildren)               return { number: '112' };
  return                               { number: '1343' };
}
