// Read only the selected universe. The game alone owns the album, including retries.
export async function hunterBag(profile: Record<string,unknown>, reset: boolean) {
  const raw = profile[reset ? 'catchHunterBagV2' : 'catchHunterBagV1'];
  if (raw === undefined) return { kinds: 0, catches: 0 };
  if (typeof raw !== 'string' || raw.length > 950000) return null;
  try {
    let text = raw;
    if (raw.startsWith('gz:')) {
      const bytes = Uint8Array.from(atob(raw.slice(3)), c => c.charCodeAt(0));
      const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
      const parts: BlobPart[] = [];
      let size = 0;
      for (;;) {
        const chunk = await reader.read();
        if (chunk.done) break;
        size += chunk.value.byteLength;
        if (size > 8000000) { await reader.cancel(); return null; }
        parts.push(chunk.value);
      }
      text = await new Blob(parts).text();
    }
    const data = JSON.parse(text);
    if (data.v !== 1 || !Array.isArray(data.rows) || data.rows.length > 3574) return null;
    const seen = new Set<string>();
    let kinds = 0, catches = 0;
    for (const row of data.rows) {
      if (!Array.isArray(row) || row.length !== 8 || typeof row[0] !== 'string' || seen.has(row[0])) return null;
      seen.add(row[0]);
      if (row.slice(1,4).some(n => !Number.isSafeInteger(n) || n < 0)) return null;
      const count = row[1] + row[2] + row[3];
      if (count > 0) kinds++; // Rhythm points can exist before the first catch.
      catches += count;
      if (!Number.isSafeInteger(catches)) return null;
    }
    return { kinds, catches };
  } catch {
    // A newer format or unsupported decompression must never block an exam.
    return null;
  }
}
