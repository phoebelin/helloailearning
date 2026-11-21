/** Split tagged lyrics ("[verse]", "[chorus]") into sections. Untagged text becomes one verse. */

export interface LyricSection {
  name: string;
  lines: string[];
}

const TAG = /^\[([^\]]{1,40})\]$/;

export function parseLyricSections(lyrics: string): LyricSection[] {
  const sections: LyricSection[] = [];
  let current: LyricSection | null = null;
  for (const raw of lyrics.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const tag = TAG.exec(line);
    if (tag) {
      current = { name: tag[1].trim().toLowerCase(), lines: [] };
      sections.push(current);
      continue;
    }
    if (!current) {
      current = { name: 'verse', lines: [] };
      sections.push(current);
    }
    current.lines.push(line.slice(0, 200));
  }
  return sections.filter((s) => s.lines.length > 0);
}
