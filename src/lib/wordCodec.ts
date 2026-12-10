import emojiData from "../data/emoji-data.json";
import sourceWords from "../data/words.json";
import {
  codePoints,
  codePointsFromString,
  compareCodePointStrings,
  graphemeParts,
  isEmojiLike
} from "./unicode";

const UNIVERSAL_KEY = "emojibook-universal-key-v1";
const PREFIX_COUNT = 10;
const BYTE_COUNT = 256;
const VARIATION_SELECTOR_16 = 0xfe0f;
const ZERO_WIDTH_JOINER = 0x200d;

export const dictionarySize = sourceWords.length;

// An FNV-1a hash and a small deterministic PRNG seed every keyed shuffle.
function hashString(text: string): number {
  let hash = 2166136261;
  for (const point of codePoints(text)) {
    hash ^= point;
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let result = Math.imul(value ^ (value >>> 15), 1 | value);
    result = (result + Math.imul(result ^ (result >>> 7), 61 | result)) ^ result;
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], key: string): T[] {
  const result = [...items];
  const random = mulberry32(hashString(key));

  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }

  return result;
}

const canonicalByLoose = emojiData.canonicalByLoose as Record<string, string>;
const emojiPool = [...new Set(Object.values(canonicalByLoose))].sort(compareCodePointStrings);

// Simple single-code-point emoji are assigned to the most frequent words first.
// Complex sequences cover the remaining dictionary words.
const simpleEmoji = emojiPool.filter((emoji) => codePoints(emoji).length === 1);
const stableEmoji = emojiPool.filter((emoji) => {
  const points = codePoints(emoji);
  return points.length > 1 && !points.includes(ZERO_WIDTH_JOINER);
});
const joinedEmoji = emojiPool.filter((emoji) => codePoints(emoji).includes(ZERO_WIDTH_JOINER));
const simplePool = shuffle(simpleEmoji, `${UNIVERSAL_KEY}:simple`);
const stablePool = shuffle(stableEmoji, `${UNIVERSAL_KEY}:stable`);
const joinedPool = shuffle(joinedEmoji, `${UNIVERSAL_KEY}:joined`);
const allPool = shuffle(emojiPool, `${UNIVERSAL_KEY}:all`);

// These two emoji mark the boundaries of a spelled fallback word and are
// therefore never assigned as one-emoji dictionary codes.
const spellMarker = simplePool[0];
const endMarker = simplePool[1];
const prefixEmojis = stablePool.slice(0, PREFIX_COUNT);
const singleEmojis = [
  ...simplePool.slice(2),
  ...stablePool.slice(PREFIX_COUNT),
  ...joinedPool
];
const byteEmojis = simplePool.slice(2, 2 + BYTE_COUNT);

const prefixSet = new Set(prefixEmojis);
const byteValues = new Map(byteEmojis.map((emoji, index) => [emoji, index]));
const allEmoji = new Set(emojiPool);

const words = sourceWords.map((word) => word.toLowerCase());
const codeByWord = new Map<string, string[]>();
const singleToWord = new Map<string, string>();
const rareByPrefix = new Map<string, Map<string, string>>();

for (let index = 0; index < words.length; index += 1) {
  const word = words[index];

  if (index < singleEmojis.length) {
    const emoji = singleEmojis[index];
    codeByWord.set(word, [emoji]);
    singleToWord.set(emoji, word);
    continue;
  }

  const rareIndex = index - singleEmojis.length;
  const prefix = prefixEmojis[rareIndex % prefixEmojis.length];
  const second = allPool[Math.floor(rareIndex / prefixEmojis.length)];
  if (!prefix || !second) continue;

  codeByWord.set(word, [prefix, second]);
  const bucket = rareByPrefix.get(prefix) ?? new Map<string, string>();
  bucket.set(second, word);
  rareByPrefix.set(prefix, bucket);
}

interface TrieNode {
  children: Map<number, TrieNode>;
  token?: string;
}

// A trie lets the decoder match complete emoji sequences, including ZWJ
// sequences, instead of consuming unrelated code points one at a time.
const tokenRoot: TrieNode = { children: new Map() };

for (const emoji of emojiPool) {
  let node = tokenRoot;
  for (const point of codePoints(emoji)) {
    // VS16 is presentation-only; ignoring it keeps codes readable when a
    // platform drops or adds the selector.
    if (point === VARIATION_SELECTOR_16) continue;
    let child = node.children.get(point);
    if (!child) {
      child = { children: new Map() };
      node.children.set(point, child);
    }
    node = child;
  }
  node.token = emoji;
}

interface TokenMatch {
  token: string;
  end: number;
}

// Walk the trie and retain the longest token found on the path.
function matchToken(points: number[], start: number): TokenMatch | null {
  let node = tokenRoot;
  let position = start;
  let match: TokenMatch | null = null;

  while (position < points.length) {
    if (points[position] === VARIATION_SELECTOR_16) {
      position += 1;
      if (node.token) match = { token: node.token, end: position };
      continue;
    }

    const child = node.children.get(points[position]);
    if (!child) break;
    node = child;
    position += 1;
    if (node.token) match = { token: node.token, end: position };
  }

  return match;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });

// Unknown words are written as UTF-8 bytes between two markers. This preserves
// their case and allows arbitrary text to round-trip without another dictionary.
function spellWord(word: string): string[] {
  const bytes = encoder.encode(word);
  return [
    spellMarker,
    ...Array.from(bytes, (byte) => byteEmojis[byte]),
    endMarker
  ];
}

function codeForWord(word: string): {
  tokens: string[];
  unknown: boolean;
} {
  const tokens = codeByWord.get(word.toLowerCase());
  return tokens
    ? { tokens, unknown: false }
    : { tokens: spellWord(word), unknown: true };
}

export interface EncodeResult {
  wire: string;
  wordCount: number;
  emojiCount: number;
  unknownWords: string[];
  error?: string;
}

export interface DecodeIssue {
  emoji: string;
  message: string;
  codePoints: string[];
}

export interface DecodeResult {
  text: string;
  issues: DecodeIssue[];
}

function findInputEmoji(text: string): string | null {
  for (const part of graphemeParts(text)) {
    if (allEmoji.has(part) || isEmojiLike(part)) return part;
  }
  return null;
}

export function encodeText(text: string): EncodeResult {
  const foundEmoji = findInputEmoji(text);
  if (foundEmoji) {
    return {
      wire: "",
      wordCount: 0,
      emojiCount: 0,
      unknownWords: [],
      error: `Remove the emoji ${foundEmoji} from the text before encoding.`
    };
  }

  const output: string[] = [];
  const unknownWords: string[] = [];
  let wordCount = 0;
  let emojiCount = 0;
  let lastIndex = 0;

  for (const match of text.matchAll(/[\p{L}\p{N}]+/gu)) {
    const start = match.index ?? 0;
    const word = match[0];
    output.push(text.slice(lastIndex, start));

    const code = codeForWord(word);
    output.push(code.tokens.join(""));
    emojiCount += code.tokens.length;
    wordCount += 1;
    if (code.unknown) unknownWords.push(word);

    lastIndex = start + word.length;
  }

  output.push(text.slice(lastIndex));

  return {
    wire: output.join(""),
    wordCount,
    emojiCount,
    unknownWords: [...new Set(unknownWords)]
  };
}

export function decodeText(wire: string): DecodeResult {
  const points = codePoints(wire);
  // Precompute grapheme boundaries so decoding unknown text does not segment
  // the remaining input again for every character.
  const graphemeEnds = new Map<number, number>();
  let graphemeStart = 0;

  for (const part of graphemeParts(wire)) {
    const end = graphemeStart + codePoints(part).length;
    graphemeEnds.set(graphemeStart, end);
    graphemeStart = end;
  }

  const issues: DecodeIssue[] = [];
  let text = "";
  let index = 0;

  while (index < points.length) {
    const match = matchToken(points, index);

    if (!match) {
      const end = graphemeEnds.get(index) ?? Math.min(index + 1, points.length);
      const literal = String.fromCodePoint(...points.slice(index, end));
      if (isEmojiLike(literal)) {
        issues.push({
          emoji: literal,
          message: "This emoji is not part of the universal word key.",
          codePoints: codePointsFromString(literal)
        });
      } else {
        text += literal;
      }
      index = end;
      continue;
    }

    const token = match.token;

    if (token === spellMarker) {
      let position = match.end;
      const bytes: number[] = [];
      let closed = false;
      let damaged = false;

      while (position < points.length) {
        const next = matchToken(points, position);
        if (!next) break;

        if (next.token === endMarker) {
          position = next.end;
          closed = true;
          break;
        }

        const byte = byteValues.get(next.token);
        if (byte === undefined) {
          issues.push({
            emoji: next.token,
            message: "This is not a valid character in a spelled word.",
            codePoints: codePointsFromString(next.token)
          });
          damaged = true;
          position = next.end;
          break;
        }

        bytes.push(byte);
        position = next.end;
      }

      if (closed) {
        try {
          text += decoder.decode(Uint8Array.from(bytes));
        } catch {
          issues.push({
            emoji: spellMarker,
            message: "A spelled word is damaged.",
            codePoints: codePointsFromString(spellMarker)
          });
        }
      } else if (!damaged) {
        issues.push({
          emoji: spellMarker,
          message: "A spelled word is missing its end marker.",
          codePoints: codePointsFromString(spellMarker)
        });
      }

      index = position;
      continue;
    }

    if (prefixSet.has(token)) {
      const next = matchToken(points, match.end);
      if (!next) {
        issues.push({
          emoji: token,
          message: "A two-emoji word code is missing its second emoji.",
          codePoints: codePointsFromString(token)
        });
        index = match.end;
        continue;
      }

      const word = rareByPrefix.get(token)?.get(next.token);
      if (word) {
        text += word;
      } else {
        issues.push({
          emoji: `${token}${next.token}`,
          message: "This two-emoji sequence is not a word code.",
          codePoints: [...codePointsFromString(token), ...codePointsFromString(next.token)]
        });
      }
      index = next.end;
      continue;
    }

    const word = singleToWord.get(token);
    if (word !== undefined) {
      text += word;
      index = match.end;
      continue;
    }

    issues.push({
      emoji: token,
      message:
        token === endMarker
          ? "This end marker does not belong here."
          : "This emoji is not a word code in this position.",
      codePoints: codePointsFromString(token)
    });
    index = match.end;
  }

  return { text, issues };
}
