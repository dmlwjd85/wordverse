// Both the dictionary import and the reader use the same sound + root.
// Do not use a Korean gloss as an identifier for a colour.
const variants: Record<string, string> = { 牀: '床', 為: '爲', 敎: '教', 强: '強', 眞: '真' };
export function malbitKey(sound: string, root: string) {
  const normalized = root.normalize('NFC');
  return sound + (variants[normalized] ?? normalized);
}

export const treeRoots: Record<string, string> = {
  가로수: '街路樹',
  수목원: '樹木園',
  과수원: '果樹園',
  침엽수: '針葉樹',
  활엽수: '闊葉樹',
  상록수: '常綠樹',
};
