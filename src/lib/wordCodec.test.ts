import fc from "fast-check";
import { describe, expect, it } from "vitest";
import words from "../data/words.json";
import { graphemeParts } from "./unicode";
import { decodeText, dictionarySize, encodeText } from "./wordCodec";

const oneEmojiWordCount = 3951;

describe("universal word codes", () => {
  it("encodes common words as one emoji each", () => {
    const result = encodeText("your Random");
    expect(result.error).toBeUndefined();
    expect(result.wordCount).toBe(2);
    expect(result.emojiCount).toBe(2);
    expect(decodeText(result.wire).text).toBe("your random");
  });

  it("preserves punctuation and spacing", () => {
    const result = encodeText("Random,  world!\nSee you.");
    expect(result.emojiCount).toBe(4);
    const decoded = decodeText(result.wire);
    expect(decoded.issues).toEqual([]);
    expect(decoded.text).toBe("random,  world!\nsee you.");
  });

  it("decodes without spaces between codes", () => {
    const words = encodeText("your random hello world").wire.replace(/\s+/gu, "");
    expect(decodeText(words).text).toBe("yourrandomhelloworld");
  });

  it("accepts missing emoji presentation selectors", () => {
    const encoded = encodeText("your Random");
    const stripped = encoded.wire.replace(/\uFE0F/gu, "");
    const decoded = decodeText(stripped);
    expect(decoded.issues).toEqual([]);
    expect(decoded.text).toBe("your random");
  });

  it("is deterministic", () => {
    expect(encodeText("same words").wire).toBe(encodeText("same words").wire);
    expect(decodeText(encodeText("same words").wire).text).toBe("same words");
  });

  it("uses two emoji for a rare dictionary word", () => {
    const rare = words[5000];
    const encoded = encodeText(rare);
    expect(encoded.emojiCount).toBe(2);
    expect(decodeText(encoded.wire).text).toBe(rare);
  });

  it("uses one emoji for the first 3,951 words and two for the rest", () => {
    words.forEach((word, index) => {
      expect(encodeText(word).emojiCount).toBe(index < oneEmojiWordCount ? 1 : 2);
    });
  });

  it("encodes numbers through the same fallback", () => {
    const encoded = encodeText("room 42");
    const decoded = decodeText(encoded.wire);
    expect(decoded.issues).toEqual([]);
    expect(decoded.text).toBe("room 42");
  });

  it("spells words outside the dictionary and preserves their case", () => {
    const encoded = encodeText("NebulaForge");
    expect(encoded.unknownWords).toEqual(["NebulaForge"]);
    expect(encoded.emojiCount).toBeGreaterThan(2);
    const decoded = decodeText(encoded.wire);
    expect(decoded.issues).toEqual([]);
    expect(decoded.text).toBe("NebulaForge");
  });

  it("rejects emoji in the text input", () => {
    const result = encodeText("hello 🌙");
    expect(result.error).toContain("Remove the emoji");
    expect(result.wire).toBe("");
  });

  it("reports unknown emoji in a coded message", () => {
    const decoded = decodeText("🇺");
    expect(decoded.issues).toHaveLength(1);
    expect(decoded.issues[0].message).toContain("not part");
  });

  it("reports truncated codes", () => {
    const rare = encodeText(words[5000]).wire;
    const rareParts = graphemeParts(rare);
    const rareIssue = decodeText(rareParts.slice(0, -1).join("")).issues[0];
    expect(rareIssue.message).toContain("missing its second emoji");

    const spelled = encodeText("NebulaForge").wire;
    const spelledParts = graphemeParts(spelled);
    const spelledIssue = decodeText(spelledParts.slice(0, -1).join("")).issues[0];
    expect(spelledIssue.message).toContain("missing its end marker");
  });

  it("has no duplicate codes across the dictionary", () => {
    const codes = new Set<string>();
    for (const word of words) {
      codes.add(encodeText(word).wire);
    }
    expect(codes.size).toBe(dictionarySize);
  });

  it("round-trips every dictionary word", () => {
    for (const word of words) {
      const encoded = encodeText(word);
      expect(encoded.error).toBeUndefined();
      expect(decodeText(encoded.wire).text).toBe(word.toLowerCase());
    }
  });
});

describe("properties", () => {
  it("round-trips lowercase text with punctuation", () => {
    const characters = "abcdefghijklmnopqrstuvwxyz0123456789 .,!?'\"\n-:;()";
    fc.assert(
      fc.property(
        fc
          .array(fc.constantFrom(...characters.split("")), { maxLength: 80 })
          .map((parts) => parts.join("")),
        (text) => {
          const encoded = encodeText(text);
          const decoded = decodeText(encoded.wire);
          return encoded.error === undefined && decoded.issues.length === 0 && decoded.text === text;
        }
      )
    );
  });

  it("round-trips random sequences of dictionary words", () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 0, max: words.length - 1 }), {
          minLength: 1,
          maxLength: 10
        }),
        (indices) => {
          const selected = indices.map((index) => words[index]);
          const text = selected.join(" ");
          const encoded = encodeText(text);
          const decoded = decodeText(encoded.wire);
          return decoded.issues.length === 0 && decoded.text === text.toLowerCase();
        }
      )
    );
  });
});
