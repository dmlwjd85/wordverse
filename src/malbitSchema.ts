export const palette = [
  '#FF716E',
  '#FFA452',
  '#FFE264',
  '#68F4A3',
  '#59BEFF',
  '#969EFF',
  '#D495FF',
  '#FF86C6',
  '#BFC8DA',
  '#D9A52B',
];
export type Entry = { hun: string; grade: number; color: string };
export type Snapshot = { schema: 1; version: number; entries: Record<string, Entry> };
export function valid(data: Snapshot) {
  return (
    data?.schema === 1 &&
    Number.isSafeInteger(data.version) &&
    data.version >= 0 &&
    data.entries &&
    typeof data.entries === 'object' &&
    !Array.isArray(data.entries) &&
    Object.entries(data.entries).every(
      ([key, v]) =>
        /^[가-힣][㐀-䶿一-鿿]$/.test(key) &&
        typeof v?.hun === 'string' &&
        /^(?=.{1,36}$)[가-힣 ·]*[가-힣][가-힣 ·]*(?:\([가-힣 ·]*[가-힣][가-힣 ·]*\))?$/.test(v.hun) &&
        /[가-힣]/.test(v.hun) &&
        Number.isInteger(v.grade) &&
        v.grade >= 1 &&
        v.grade <= 10 &&
        palette[v.grade - 1] === v.color,
    )
  );
}
