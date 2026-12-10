// The segmenter is cached because constructing it repeatedly is expensive.
// Without it, a single code point is the safest fallback boundary.
let segmenter: Intl.Segmenter | null = null;

function getSegmenter() {
  if (segmenter) return segmenter;
  if (typeof Intl.Segmenter !== "function") return null;
  segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
  return segmenter;
}

export function codePoints(text: string): number[] {
  return Array.from(text, (character) => character.codePointAt(0) ?? 0);
}

export function codePointsFromString(text: string): string[] {
  return codePoints(text).map(
    (point) => `U+${point.toString(16).toUpperCase().padStart(4, "0")}`
  );
}

export function compareCodePointStrings(left: string, right: string): number {
  const a = codePoints(left);
  const b = codePoints(right);
  const length = Math.min(a.length, b.length);
  for (let index = 0; index < length; index += 1) {
    if (a[index] !== b[index]) return a[index] - b[index];
  }
  return a.length - b.length;
}

export function graphemeParts(text: string): string[] {
  const active = getSegmenter();
  if (!active) return Array.from(text);
  return Array.from(active.segment(text), (part) => part.segment);
}

export function isEmojiLike(text: string): boolean {
  return /[\p{Extended_Pictographic}\p{Regional_Indicator}]/u.test(text);
}
